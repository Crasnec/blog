/**
 * Server-side Flint chart preparation: validates inputs, overlays, and
 * interactions with `flint-chart/validate`, compiles via `assembleVegaLite` to
 * catch any backend errors at build time, and serializes the spec cleanly for
 * the lazy client runtime.
 */
import type { ChartAssemblyInput, ThemeSpec } from "flint-chart/core";
import { validateChart } from "flint-chart/validate";
import { assembleVegaLite } from "flint-chart/vegalite";
import {
    buildFlintTheme,
    DEFAULT_LIGHT_PALETTE,
    themeFlintUpdates,
} from "#src/figures/flint/theme.ts";
import { t } from "#src/strings.ts";

export interface FlintChartProps {
    spec: ChartAssemblyInput;
    /** What the reader should watch for. */
    caption?: string;
    /** Screen-reader description; defaults to caption or chart title. */
    label?: string;
    /** Optional height override in CSS pixels. */
    height?: number;
}

export interface PreparedFlintChart {
    chartType: string;
    description: string;
    serialized: string;
    height: number;
    fixedHeight: boolean;
    hasInteractive: boolean;
    hint: string | undefined;
}

const DEFAULT_THEME = buildFlintTheme(DEFAULT_LIGHT_PALETTE);

const FATAL_WARNING_CODES = new Set([
    "update_not_applied",
    "unsupported_interaction",
    "invalid_updates",
]);

function safeJsonScript(value: ChartAssemblyInput): string {
    return JSON.stringify(value)
        .replace(/</gu, "\\u003c")
        .replace(/\u2028/gu, "\\u2028")
        .replace(/\u2029/gu, "\\u2029");
}

function interactionHint(spec: ChartAssemblyInput): string | undefined {
    const entries = spec.interaction_spec?.interactions ?? [];
    if (entries.length === 0) {
        return undefined;
    }
    const types = new Set(entries.map((entry) => (typeof entry === "string" ? entry : entry.type)));
    const parts: string[] = [];
    if (types.has("brush-zoom")) {
        parts.push(t("figure.hint.zoom"));
    } else if (types.has("select") || types.has("lasso-select") || types.has("brush-x")) {
        parts.push(t("figure.hint.select"));
    }
    if (types.has("inspect-index") || types.has("inspect")) {
        parts.push(t("figure.hint.inspect"));
    }
    if (types.has("click-highlight") || types.has("axis-highlight")) {
        parts.push(t("figure.hint.highlight"));
    }
    if (types.has("legend-toggle")) {
        parts.push(t("figure.hint.legend"));
    }
    if (parts.length === 0) {
        return undefined;
    }
    if (types.has("brush-zoom") || types.has("click-highlight") || types.has("select")) {
        parts.push(t("figure.hint.reset"));
    }
    return parts.join(" · ");
}

export function prepareFlintChart(
    input: FlintChartProps,
    theme: ThemeSpec = DEFAULT_THEME,
): PreparedFlintChart {
    const { spec, caption, label, height } = input;
    if (height !== undefined && (!Number.isFinite(height) || height <= 0)) {
        throw new Error("<FlintChart>: height must be a positive finite number");
    }

    const baseSize =
        height !== undefined
            ? {
                width: spec.chart_spec.baseSize?.width ?? 560,
                height,
            }
            : spec.chart_spec.baseSize;

    const normalized: ChartAssemblyInput = {
        ...spec,
        chart_spec: {
            ...spec.chart_spec,
            ...(baseSize ? { baseSize } : {}),
        },
        options: {
            ...spec.options,
            addTooltips: spec.options?.addTooltips ?? true,
        },
    };

    const themedUpdates = themeFlintUpdates(normalized.updates, DEFAULT_LIGHT_PALETTE);
    const themed: ChartAssemblyInput = {
        ...normalized,
        ...(themedUpdates ? { updates: themedUpdates } : {}),
        theme_spec: spec.theme_spec ?? theme,
    };

    const result = validateChart(themed, "vegalite");
    const fatalWarnings = result.warnings.filter((warning) =>
        FATAL_WARNING_CODES.has(warning.code),
    );
    if (!result.valid || result.errors.length > 0 || fatalWarnings.length > 0) {
        const problems = [...result.errors, ...fatalWarnings]
            .map((warning) => `[${warning.code}] ${warning.message}`)
            .join("; ");
        throw new Error(
            `<FlintChart chartType="${spec.chart_spec.chartType}"> failed validation: ${problems}`,
        );
    }

    // Exercise the Vega-Lite compiler during build so any assembly bug fails early.
    assembleVegaLite(themed);

    const resolvedHeight = Math.max(
        140,
        Math.round(height ?? baseSize?.height ?? result.computedSize?.height ?? 300),
    );
    const hasInteractive = (spec.interaction_spec?.interactions.length ?? 0) > 0;

    return {
        chartType: spec.chart_spec.chartType,
        description: label ?? caption ?? spec.chart_spec.title ?? spec.chart_spec.chartType,
        serialized: safeJsonScript(normalized),
        height: resolvedHeight,
        fixedHeight: height !== undefined,
        hasInteractive,
        hint: interactionHint(normalized),
    };
}
