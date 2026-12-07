/**
 * Lazy browser renderer for Flint Vega-Lite interactive charts.
 *
 * Imports only `flint-chart/interactive/vegalite`, keeping other backends out
 * of the client bundle. Charts mount lazily near the viewport (or immediately
 * when `?figure-at=` is present for screenshot checks), read the blog's active
 * CSS palette tokens for both light and dark modes, adapt to container resizes,
 * and tear down cleanly across Astro page swaps.
 */
import type { ChartAssemblyInput, ThemeSpec } from "flint-chart/core";
import { mountChart, type InteractiveChartSurface } from "flint-chart/interactive/vegalite";
import {
    buildFlintTheme,
    mixHex,
    themeFlintUpdates,
    type FlintPalette,
} from "#src/figures/flint/theme.ts";
import { isJsonObject, parseJson } from "#src/utils/json.ts";

interface MountedFlint {
    root: HTMLElement;
    stage: HTMLElement;
    resetButton: HTMLButtonElement | null;
    spec: ChartAssemblyInput;
    fixedHeight: boolean;
    surface: InteractiveChartSurface | null;
    width: number;
    mounting: number;
    visible: boolean;
}

const instances = new Set<MountedFlint>();
let intersectionObserver: IntersectionObserver | null = null;
let resizeObserver: ResizeObserver | null = null;
let themeObserver: MutationObserver | null = null;
let themeKey = "";
let globalsWired = false;
let resizeTimer: number | null = null;
let probeCanvas: HTMLCanvasElement | null = null;

function isShotMode(): boolean {
    return new URLSearchParams(location.search).has("figure-at");
}

function resolveColorHex(cssColor: string, fallback: string): string {
    const raw = cssColor.trim();
    if (!raw || raw === "transparent") {
        return fallback;
    }
    probeCanvas ??= document.createElement("canvas");
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const ctx = probeCanvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
        return fallback;
    }
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = "rgba(0, 0, 0, 0)";
    ctx.fillStyle = raw;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const alpha = data[3] ?? 0;
    if (alpha < 250) {
        return fallback;
    }
    const hex = (channel: number) => channel.toString(16).padStart(2, "0");
    return `#${hex(data[0] ?? 0)}${hex(data[1] ?? 0)}${hex(data[2] ?? 0)}`;
}

function readBlogPalette(): FlintPalette {
    const style = getComputedStyle(document.documentElement);
    const token = (name: string, fallback: string) =>
        style.getPropertyValue(name).trim() || fallback;
    const dark = document.documentElement.classList.contains("dark");
    const fallbackBg = token("--hex-bg", dark ? "#000000" : "#ffffff");
    const raised = style.getPropertyValue("--paper-raised").trim();
    return {
        bg: resolveColorHex(raised, fallbackBg),
        surface: token("--hex-surface", dark ? "#171614" : "#f3f3f3"),
        ink: token("--hex-ink", dark ? "#fcfcfc" : "#000000"),
        inkMuted: token("--hex-ink-muted", dark ? "#ababab" : "#5e5e5e"),
        rule: token("--hex-rule", dark ? "#454240" : "#c8c4c0"),
        accent: token("--hex-accent", dark ? "#ff7a3d" : "#bf3100"),
        accentSoft: token("--hex-accent-soft", dark ? "#362f00" : "#fbec4c"),
        sans: token("--font-sans", "ui-sans-serif, system-ui, sans-serif"),
        mono: token("--font-mono", "ui-monospace, monospace"),
        dark,
    };
}

function currentThemeKey(palette: FlintPalette): string {
    return `${String(palette.dark)}|${palette.bg}|${palette.ink}|${palette.accent}`;
}

const ENGLISH_MONTHS: Record<string, string> = {
    January: "1월",
    February: "2월",
    March: "3월",
    April: "4월",
    May: "5월",
    June: "6월",
    July: "7월",
    August: "8월",
    September: "9월",
    October: "10월",
    November: "11월",
    December: "12월",
};

function relativeLuminance(hex: string): number {
    const clean = hex.trim().replace(/^#/u, "");
    if (clean.length !== 6) {
        return 0;
    }
    const channel = (start: number) => {
        const s = Number.parseInt(clean.slice(start, start + 2), 16) / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
}

function polishRenderedSvg(
    host: HTMLElement,
    chartType: string,
    palette: FlintPalette,
): void {
    // 1. Vega-Lite falls back to #4c78a8 on degenerate marks (e.g. zero-IQR boxplots).
    const fallbackInk = mixHex(palette.bg, palette.ink, palette.dark ? 0.86 : 0.82);
    for (const el of host.querySelectorAll<SVGElement>('[stroke="#4c78a8"], [fill="#4c78a8"]')) {
        if (el.getAttribute("stroke") === "#4c78a8") {
            el.setAttribute("stroke", fallbackInk);
        }
        if (el.getAttribute("fill") === "#4c78a8") {
            el.setAttribute("fill", fallbackInk);
        }
    }

    // 2. Localize English d3-time-format month labels when the page is Korean.
    if (document.documentElement.lang.toLowerCase().startsWith("ko")) {
        for (const label of host.querySelectorAll<SVGTextElement>(".role-axis-label text")) {
            const raw = label.textContent.trim();
            const direct = ENGLISH_MONTHS[raw];
            if (direct) {
                label.textContent = direct;
                continue;
            }
            const monthYear = /^([A-Z][a-z]+)\s+(\d{4})$/u.exec(raw);
            const koMonth = monthYear?.[1] ? ENGLISH_MONTHS[monthYear[1]] : undefined;
            if (koMonth && monthYear?.[2]) {
                label.textContent = `${monthYear[2]} ${koMonth}`;
            }
        }
    }

    // 3. Ensure heatmap cell value labels maintain crisp contrast against dark sequential ramps.
    if (palette.dark && chartType === "Heatmap") {
        const rects = [...host.querySelectorAll<SVGElement>(".mark-rect.layer_0_marks path")];
        const texts = [...host.querySelectorAll<SVGTextElement>(".mark-text.layer_1_marks text")];
        if (rects.length > 0 && rects.length === texts.length) {
            for (let i = 0; i < rects.length; i++) {
                const fill = rects[i]?.getAttribute("fill") ?? "";
                const hex = resolveColorHex(fill, palette.bg);
                const lum = relativeLuminance(hex);
                texts[i]?.setAttribute("fill", lum > 0.34 ? palette.bg : palette.ink);
            }
        }
    }
}

function buildSizedInput(
    spec: ChartAssemblyInput,
    theme: ThemeSpec,
    palette: FlintPalette,
    stageWidth: number,
    fixedHeight: boolean,
): { input: ChartAssemblyInput; availableSize: { width: number; height?: number } } {
    const width = Math.max(240, Math.floor(stageWidth));
    const baseW = spec.chart_spec.baseSize?.width ?? 560;
    const baseH = spec.chart_spec.baseSize?.height ?? 300;
    const narrow = width < 520;
    const targetWidth = Math.min(width, narrow ? width : Math.max(baseW, Math.min(width, 640)));
    const targetHeight = fixedHeight
        ? baseH
        : narrow
            ? Math.max(170, Math.round(baseH * 0.86))
            : baseH;

    const updates = themeFlintUpdates(spec.updates, palette);

    const input: ChartAssemblyInput = {
        ...spec,
        chart_spec: {
            ...spec.chart_spec,
            baseSize: { width: targetWidth, height: targetHeight },
            canvasSize: { width, height: Math.max(targetHeight + 140, 420) },
        },
        ...(updates ? { updates } : {}),
        theme_spec: spec.theme_spec ?? theme,
        options: {
            ...spec.options,
            addTooltips: spec.options?.addTooltips ?? true,
        },
    };
    return {
        input,
        availableSize: { width },
    };
}

async function renderEntry(entry: MountedFlint, palette: FlintPalette): Promise<void> {
    const stageWidth = entry.stage.clientWidth || entry.root.clientWidth || 560;
    const token = ++entry.mounting;
    entry.surface?.destroy();
    entry.surface = null;
    entry.stage.replaceChildren();
    entry.root.classList.remove("is-ready");
    if (entry.resetButton) {
        entry.resetButton.hidden = true;
    }

    const host = document.createElement("div");
    host.className = "flint-host";
    entry.stage.append(host);

    const theme = buildFlintTheme(palette);
    const { input, availableSize } = buildSizedInput(
        entry.spec,
        theme,
        palette,
        stageWidth,
        entry.fixedHeight,
    );
    const ariaLabel = entry.stage.getAttribute("aria-label") ?? undefined;
    const surface = mountChart(host, input, {
        backend: "vegalite",
        renderer: "svg",
        background: "transparent",
        availableSize,
        ...(ariaLabel ? { ariaLabel } : {}),
    });
    entry.surface = surface;
    entry.width = stageWidth;

    surface.onChange(({ state }) => {
        if (!entry.resetButton) {
            return;
        }
        const modified =
            state.selected.length > 0 ||
            (state.hidden?.length ?? 0) > 0 ||
            state.viewport !== undefined ||
            (state.annotations?.length ?? 0) > 0;
        entry.resetButton.hidden = !modified;
    });

    try {
        await surface.ready;
    } catch (error) {
        if (token === entry.mounting) {
            console.error("Failed to render Flint chart:", error);
        }
        return;
    }

    if (token !== entry.mounting || !entry.root.isConnected) {
        surface.destroy();
        return;
    }

    polishRenderedSvg(host, entry.spec.chart_spec.chartType, palette);
    entry.root.classList.add("is-ready");
}

function handleThemeChange(): void {
    const palette = readBlogPalette();
    const nextKey = currentThemeKey(palette);
    if (nextKey === themeKey) {
        return;
    }
    themeKey = nextKey;
    for (const entry of instances) {
        if (entry.visible && entry.root.isConnected) {
            void renderEntry(entry, palette);
        }
    }
}

function handleResize(): void {
    if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
    }
    resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        const palette = readBlogPalette();
        for (const entry of instances) {
            if (!entry.visible || !entry.root.isConnected || !entry.surface) {
                continue;
            }
            const nextWidth = entry.stage.clientWidth;
            if (nextWidth <= 0 || Math.abs(nextWidth - entry.width) < 16) {
                continue;
            }
            void renderEntry(entry, palette);
        }
    }, 120);
}

function teardownAll(): void {
    if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
        resizeTimer = null;
    }
    intersectionObserver?.disconnect();
    intersectionObserver = null;
    resizeObserver?.disconnect();
    resizeObserver = null;
    themeObserver?.disconnect();
    themeObserver = null;
    for (const entry of instances) {
        entry.mounting++;
        entry.surface?.destroy();
        entry.surface = null;
    }
    instances.clear();
    if (globalsWired) {
        document.removeEventListener("theme:change", handleThemeChange);
        document.removeEventListener("astro:before-swap", teardownAll);
        globalsWired = false;
    }
}

function readSpec(root: HTMLElement): ChartAssemblyInput | null {
    const script = root.querySelector<HTMLScriptElement>("script.flint-spec");
    if (!script?.textContent) {
        return null;
    }
    const parsed = parseJson(script.textContent);
    if (!isJsonObject(parsed) || !isJsonObject(parsed.data) || !isJsonObject(parsed.chart_spec)) {
        return null;
    }
    if (!Array.isArray(parsed.data.values) || typeof parsed.chart_spec.chartType !== "string") {
        return null;
    }
    // The spec was validated at build time by prepareFlintChart; JSON.parse preserves its shape.
    return JSON.parse(script.textContent) as ChartAssemblyInput;
}

export async function mountFlintCharts(): Promise<void> {
    const roots = [
        ...document.querySelectorAll<HTMLElement>(".figure[data-flint]:not([data-flint-bound])"),
    ];
    if (roots.length === 0) {
        return;
    }

    const palette = readBlogPalette();
    themeKey = currentThemeKey(palette);
    const immediate = isShotMode() || typeof IntersectionObserver === "undefined";

    if (!globalsWired) {
        globalsWired = true;
        document.addEventListener("theme:change", handleThemeChange);
        document.addEventListener("astro:before-swap", teardownAll);
        themeObserver = new MutationObserver(handleThemeChange);
        themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class"],
        });
    }

    if (!immediate && !intersectionObserver) {
        intersectionObserver = new IntersectionObserver(
            (entries) => {
                const livePalette = readBlogPalette();
                for (const change of entries) {
                    if (!change.isIntersecting) {
                        continue;
                    }
                    const target = [...instances].find((item) => item.root === change.target);
                    if (!target || target.visible) {
                        continue;
                    }
                    target.visible = true;
                    intersectionObserver?.unobserve(change.target);
                    void renderEntry(target, livePalette);
                }
            },
            { rootMargin: "320px 0px" },
        );
    }

    if (!resizeObserver && typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(handleResize);
    }

    const readyPromises: Promise<void>[] = [];

    for (const root of roots) {
        const stage = root.querySelector<HTMLElement>(".flint-stage");
        const spec = readSpec(root);
        if (!stage || !spec) {
            continue;
        }
        root.dataset.flintBound = "1";
        const resetButton = root.querySelector<HTMLButtonElement>(".flint-reset");
        const entry: MountedFlint = {
            root,
            stage,
            resetButton,
            spec,
            fixedHeight: root.dataset.fixedHeight !== undefined,
            surface: null,
            width: 0,
            mounting: 0,
            visible: immediate,
        };
        instances.add(entry);
        resetButton?.addEventListener("click", () => {
            void renderEntry(entry, readBlogPalette());
        });
        resizeObserver?.observe(stage);

        if (immediate) {
            readyPromises.push(renderEntry(entry, palette));
        } else {
            intersectionObserver?.observe(root);
        }
    }

    if (readyPromises.length > 0) {
        await Promise.all(readyPromises);
    }
}
