/**
 * Maps the blog's active light/dark palette tokens to a Flint `ThemeSpec`.
 * Shared between Astro build-time validation and the browser runtime so every
 * chart matches `swiss`, `graphite`, or `slate` in both colour schemes.
 */
import type { ChartUpdate, ThemeSpec } from "flint-chart/core";

export interface FlintPalette {
    bg: string;
    surface: string;
    ink: string;
    inkMuted: string;
    rule: string;
    accent: string;
    accentSoft: string;
    sans: string;
    mono: string;
    dark: boolean;
}

interface Rgb {
    r: number;
    g: number;
    b: number;
}

function parseHex(value: string): Rgb | null {
    const clean = value.trim();
    const six = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/iu.exec(clean);
    if (six?.[1] && six[2] && six[3]) {
        return {
            r: Number.parseInt(six[1], 16),
            g: Number.parseInt(six[2], 16),
            b: Number.parseInt(six[3], 16),
        };
    }
    const three = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/iu.exec(clean);
    if (three?.[1] && three[2] && three[3]) {
        return {
            r: Number.parseInt(three[1] + three[1], 16),
            g: Number.parseInt(three[2] + three[2], 16),
            b: Number.parseInt(three[3] + three[3], 16),
        };
    }
    return null;
}

export function mixHex(a: string, b: string, weight: number): string {
    const ca = parseHex(a);
    const cb = parseHex(b);
    if (!ca || !cb) {
        return a;
    }
    const t = Math.max(0, Math.min(1, weight));
    const channel = (start: number, end: number) =>
        Math.round(start + (end - start) * t)
            .toString(16)
            .padStart(2, "0");
    return `#${channel(ca.r, cb.r)}${channel(ca.g, cb.g)}${channel(ca.b, cb.b)}`;
}

export const DEFAULT_LIGHT_PALETTE: FlintPalette = {
    bg: "#ffffff",
    surface: "#f3f3f3",
    ink: "#000000",
    inkMuted: "#5e5e5e",
    rule: "#000000",
    accent: "#bf3100",
    accentSoft: "#fbec4c",
    sans: '"Space Grotesk", "IBM Plex Sans KR", ui-sans-serif, system-ui, sans-serif',
    mono: '"Space Mono", "IBM Plex Sans KR", ui-monospace, SFMono-Regular, monospace',
    dark: false,
};

export function buildFlintTheme(palette: FlintPalette): ThemeSpec {
    const grid = mixHex(palette.bg, palette.ink, palette.dark ? 0.11 : 0.08);
    const axis = mixHex(palette.bg, palette.ink, palette.dark ? 0.28 : 0.24);
    const rule = mixHex(palette.bg, palette.ink, palette.dark ? 0.28 : 0.22);
    const connector = mixHex(palette.bg, palette.ink, palette.dark ? 0.44 : 0.4);
    const zero = mixHex(palette.bg, palette.ink, palette.dark ? 0.36 : 0.34);
    const secondary = mixHex(palette.bg, palette.ink, palette.dark ? 0.56 : 0.52);

    // Match the blog's editorial restraint: one signal marker plus graduated ink neutrals.
    const categorical = palette.dark
        ? [
            palette.accent,
            mixHex(palette.bg, palette.ink, 0.86),
            mixHex(palette.bg, palette.ink, 0.52),
            mixHex(palette.bg, palette.ink, 0.34),
            "#d4a853",
            "#7d9ab3",
        ]
        : [
            palette.accent,
            mixHex(palette.bg, palette.ink, 0.82),
            mixHex(palette.bg, palette.ink, 0.48),
            mixHex(palette.bg, palette.ink, 0.3),
            "#9a6b2f",
            "#4a6478",
        ];

    const sequentialStops = palette.dark
        ? [
            mixHex(palette.bg, palette.accent, 0.14),
            mixHex(palette.bg, palette.accent, 0.34),
            mixHex(palette.bg, palette.accent, 0.56),
            mixHex(palette.bg, palette.accent, 0.78),
            palette.accent,
        ]
        : [
            mixHex(palette.bg, palette.accent, 0.08),
            mixHex(palette.bg, palette.accent, 0.28),
            mixHex(palette.bg, palette.accent, 0.52),
            mixHex(palette.bg, palette.accent, 0.76),
            palette.accent,
        ];

    const cool = palette.dark ? "#7d9ab3" : "#4a6478";
    const neutral = mixHex(palette.bg, palette.ink, palette.dark ? 0.22 : 0.12);

    return {
        id: palette.dark ? "blog-dark" : "blog-light",
        label: palette.dark ? "Blog Dark" : "Blog Light",
        ink: {
            surface: {
                source: "house",
                canvas: palette.bg,
                plot: palette.bg,
            },
            text: {
                primary: palette.ink,
                secondary: palette.inkMuted,
                muted: palette.inkMuted,
                inverse: palette.bg,
            },
            structure: {
                axis,
                grid,
                rule,
                zero,
                connector,
            },
            series: {
                single: palette.accent,
                categorical,
                categoricalExtended: [
                    ...categorical,
                    ...(palette.dark
                        ? ["#c48a9c", "#6ea89b", "#9ca86e", "#8f99a3"]
                        : ["#8a4d60", "#3d7066", "#66703d", "#5c6670"]),
                ],
                sequential: {
                    stops: sequentialStops,
                    space: "lab",
                    endpointsAgainstSurface: false,
                    consumption: "interpolate",
                },
                diverging: {
                    stops: [
                        cool,
                        mixHex(neutral, cool, 0.5),
                        neutral,
                        mixHex(neutral, palette.accent, 0.5),
                        palette.accent,
                    ],
                    neutral,
                    space: "lab",
                    endpointsAgainstSurface: false,
                    consumption: "interpolate",
                },
                status: {
                    positive: palette.accent,
                    negative: cool,
                    neutral: secondary,
                },
                overflow: palette.inkMuted,
            },
            accent: palette.accent,
        },
        type: {
            minSize: 10,
            headline: {
                family: palette.sans,
                size: 12,
                weight: 500,
                color: palette.ink,
            },
            deck: {
                family: palette.sans,
                size: 11,
                weight: 400,
                color: palette.inkMuted,
            },
            axisLabel: {
                family: palette.mono,
                size: 11,
                color: palette.inkMuted,
            },
            axisTitle: {
                family: palette.sans,
                size: 11,
                weight: 400,
                color: palette.inkMuted,
            },
            keyLabel: {
                family: palette.sans,
                size: 11,
                color: palette.inkMuted,
            },
            keyTitle: {
                family: palette.sans,
                size: 11,
                weight: 400,
                color: palette.inkMuted,
            },
            annotation: {
                family: palette.sans,
                size: 11,
                weight: 500,
                color: palette.ink,
            },
        },
        structure: {
            axis: {
                categorical: {
                    line: "omit",
                    ticks: "omit",
                    labelGap: 8,
                },
                measure: {
                    line: "omit",
                    ticks: "omit",
                    labelGap: 8,
                    tickDensity: "sparse",
                },
                x: {
                    line: "full",
                    lineWeight: 1,
                    ticks: "omit",
                    labelGap: 8,
                    tickDensity: "sparse",
                },
                y: {
                    line: "omit",
                    ticks: "omit",
                    labelGap: 8,
                    tickDensity: "sparse",
                },
            },
            grid: {
                measure: "quiet",
                category: "omit",
                style: "solid",
                weight: 1,
                zero: "quiet",
            },
            frame: "omit",
            baseline: "full",
        },
        marks: {
            bandFraction: 0.72,
            strokeWeight: 1.85,
            strokeCap: "round",
            strokeJoin: "round",
            interpolation: "linear",
            fillOpacity: 0.14,
            barOpacity: 0.88,
            areaEdge: {
                presence: "full",
                width: 1.85,
            },
            connector: {
                presence: "full",
                weight: 1.3,
            },
            tile: {
                gap: 2,
                source: "surface",
            },
            point: {
                presence: "omit",
                fill: "solid",
                size: 28,
            },
            sizeRange: [16, 220],
        },
        labels: {
            truncation: "never",
            flush: true,
        },
        legend: {
            show: "always",
            placement: ["top"],
            direction: "horizontal",
            swatch: "auto",
            title: "whenAmbiguous",
            suppressWhenAxisNames: true,
        },
        dataLabels: {
            show: "never",
        },
        annotation: {
            axisTitles: "always",
            axisTitlePlacement: "flatAboveAxis",
            axisTitleGap: 10,
            unit: "never",
            numberFormat: {
                precision: "auto",
            },
        },
        layout: {
            density: "compact",
            targetWidth: 600,
            bandStepFit: 0.9,
            titleBlock: {
                anchor: "start",
                gap: "tight",
                deckGap: "tight",
            },
        },
        interaction: {
            highlight: {
                color: palette.accent,
                width: 2,
                haloColor: palette.bg,
                haloWidth: 2,
            },
            selectionBoundary: {
                color: palette.accent,
                width: 1.5,
                opacity: 0.9,
                haloColor: palette.bg,
                haloWidth: 1.5,
                haloOpacity: 0.85,
            },
        },
    };
}

type SetOverlayOp = Extract<ChartUpdate["ops"][number], { op: "set-overlay" }>;

function isSetOverlayOp(entry: ChartUpdate["ops"][number]): entry is SetOverlayOp {
    return Reflect.get(entry, "op") === "set-overlay";
}

/**
 * Applies the active blog palette to `set-overlay` updates so overlays never
 * fall back to Vega-Lite's default `#4c78a8` steelblue.
 */
export function themeFlintUpdates(
    updates: readonly ChartUpdate[] | undefined,
    palette: FlintPalette,
): ChartUpdate[] | undefined {
    if (!updates || updates.length === 0) {
        return undefined;
    }
    const refStroke = mixHex(palette.bg, palette.ink, palette.dark ? 0.46 : 0.42);
    const pointFill = mixHex(palette.bg, palette.ink, palette.dark ? 0.88 : 0.84);
    const textFill = palette.ink;

    return updates.map((update) => ({
        ...update,
        ops: update.ops.map((entry) => {
            if (!isSetOverlayOp(entry) || !entry.value) {
                return entry;
            }
            const { value } = entry;
            const nextStyle = { ...value.style };
            if (value.mark === "rule" || value.mark === "line") {
                nextStyle.stroke ??= refStroke;
            } else if (value.mark === "point") {
                nextStyle.fill ??= pointFill;
                nextStyle.stroke ??= palette.bg;
                nextStyle.strokeWidth ??= 1;
            } else if (value.mark === "text") {
                nextStyle.fill ??= textFill;
            }
            return {
                ...entry,
                value: {
                    ...value,
                    style: nextStyle,
                },
            };
        }),
    }));
}
