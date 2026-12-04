/**
 * Maps the blog's active light/dark palette tokens to a Flint `ThemeSpec`.
 * Shared between Astro build-time validation and the browser runtime so every
 * chart matches `swiss`, `graphite`, or `slate` in both colour schemes.
 */
import type { ThemeSpec } from "flint-chart/core";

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
    const grid = mixHex(palette.bg, palette.ink, palette.dark ? 0.16 : 0.11);
    const axis = mixHex(palette.bg, palette.ink, palette.dark ? 0.56 : 0.62);
    const rule = mixHex(palette.bg, palette.ink, palette.dark ? 0.3 : 0.24);
    const connector = mixHex(palette.bg, palette.ink, palette.dark ? 0.56 : 0.48);
    const zero = mixHex(palette.bg, palette.ink, palette.dark ? 0.5 : 0.45);
    const secondary = mixHex(palette.bg, palette.ink, palette.dark ? 0.72 : 0.65);

    const categorical = palette.dark
        ? [palette.accent, palette.ink, "#60a5fa", "#34d399", "#fbbf24", "#c084fc"]
        : [palette.accent, palette.ink, "#0067a5", "#1f7a5c", "#a36a00", "#6b4c9a"];

    const sequentialStops = palette.dark
        ? [
            mixHex(palette.bg, palette.accent, 0.16),
            mixHex(palette.bg, palette.accent, 0.36),
            mixHex(palette.bg, palette.accent, 0.58),
            mixHex(palette.bg, palette.accent, 0.8),
            palette.accent,
        ]
        : [
            mixHex(palette.bg, palette.accent, 0.08),
            mixHex(palette.bg, palette.accent, 0.28),
            mixHex(palette.bg, palette.accent, 0.52),
            mixHex(palette.bg, palette.accent, 0.76),
            palette.accent,
        ];

    const cool = palette.dark ? "#60a5fa" : "#0067a5";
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
                        ? ["#f472b6", "#2dd4bf", "#a3e635", "#94a3b8"]
                        : ["#b5195f", "#1f8a8a", "#658a1f", "#5a6b78"]),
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
                size: 13,
                weight: 600,
                color: palette.ink,
            },
            deck: {
                family: palette.sans,
                size: 11,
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
                weight: 600,
                color: palette.ink,
            },
            keyLabel: {
                family: palette.sans,
                size: 11,
                color: palette.ink,
            },
            keyTitle: {
                family: palette.sans,
                size: 11,
                weight: 600,
                color: palette.inkMuted,
            },
            annotation: {
                family: palette.sans,
                size: 11,
                weight: 600,
                color: palette.ink,
            },
        },
        structure: {
            axis: {
                categorical: {
                    line: "full",
                    lineWeight: 1,
                    ticks: "omit",
                },
                measure: {
                    line: "full",
                    lineWeight: 1,
                    ticks: "full",
                    tickLength: "short",
                    tickDirection: "outward",
                },
            },
            grid: {
                measure: "quiet",
                category: "omit",
                style: "solid",
                weight: 1,
                zero: "full",
            },
            frame: "omit",
            baseline: "full",
        },
        marks: {
            bandFraction: 0.72,
            strokeWeight: 2.2,
            strokeCap: "round",
            strokeJoin: "round",
            interpolation: "linear",
            fillOpacity: 0.24,
            barOpacity: 0.9,
            areaEdge: {
                presence: "full",
                width: 2.2,
            },
            connector: {
                presence: "full",
                weight: 1.6,
            },
            tile: {
                gap: 1,
                source: "surface",
            },
            point: {
                presence: "omit",
                fill: "solid",
                size: 38,
            },
            sizeRange: [16, 260],
        },
        labels: {
            truncation: "never",
            flush: true,
        },
        legend: {
            show: "always",
            placement: ["top"],
            direction: "horizontal",
            swatch: "square",
            title: "whenAmbiguous",
            suppressWhenAxisNames: true,
        },
        dataLabels: {
            show: "never",
        },
        annotation: {
            axisTitles: "always",
            unit: "never",
            numberFormat: {
                precision: "auto",
            },
        },
        layout: {
            density: "normal",
            targetWidth: 560,
            bandStepFit: 0.5,
            titleBlock: {
                anchor: "start",
                gap: "normal",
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
