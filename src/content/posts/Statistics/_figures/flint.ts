/**
 * Think Stats (chapters 1–14) Flint chart specifications.
 *
 * Converts the pinned book datasets in `plots.json` and `chapters-09-14.json`
 * into typed Flint `ChartAssemblyInput` objects with semantic types, Korean
 * axis titles, Flint overlays/annotations, and Vega-Lite interactive presets.
 */
import type { ChartAssemblyInput, ChartUpdate, InteractionEntry } from "flint-chart/core";
import plots01to08 from "#src/content/posts/Statistics/_figures/plots.json" with { type: "json" };
import plots09to14 from "#src/content/posts/Statistics/_figures/chapters-09-14.json" with { type: "json" };
import {
    autocorrelation,
    empiricalCdf,
    gaussianKde,
    kaplanMeier,
    normalQQ,
    type SurvivalObservation,
} from "#src/figures/flint/stats.ts";

interface LineRaw {
    series: readonly { label?: string; values: readonly number[]; tone?: string }[];
    unit?: string;
    xLabels?: readonly string[];
    yMin?: number;
    yMax?: number;
    notes?: readonly { at: number; text: string }[];
}

interface ScatterRaw {
    points: readonly { x: number; y: number }[];
    title?: string;
    xLabel?: string;
    yLabel?: string;
    fit?: boolean;
}

interface GroupsRaw {
    groups: readonly { label: string; values: readonly number[] }[];
    unit?: string;
    title?: string;
    bandwidth?: number;
}

interface DistributionRaw {
    groups: readonly { label: string; samples: readonly number[] }[];
}

interface HeatmapRaw {
    rows: readonly string[];
    cols: readonly string[];
    values: readonly (readonly number[])[];
}

interface IntervalRaw {
    estimates: readonly { label: string; estimate: number; low: number; high: number }[];
    reference?: number;
    xLabel?: string;
    title?: string;
}

interface AcfRaw {
    values: readonly number[];
    lags?: number;
}

interface KaplanMeierRaw {
    groups: readonly { label: string; observations: readonly SurvivalObservation[] }[];
}

interface QQRaw {
    samples: readonly number[];
}

interface LineMeta {
    xTitle: string;
    yTitle?: string;
    xStart?: number;
    xEnd?: number;
    xKind?: "numeric" | "year-month" | "month-of-year";
    xSemantic?: string;
    ySemantic?: string;
    title?: string;
    showPoints?: boolean;
    includeZeroY?: boolean;
}

const LINE_META: Record<string, LineMeta> = {
    outlier: {
        xTitle: "마지막 관측값",
        xStart: 5,
        xEnd: 100,
        includeZeroY: true,
    },
    "exponential-models": {
        xTitle: "경과 시간 (분)",
        xStart: 0,
        xEnd: 60,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    "chap06-039-0": {
        xTitle: "출생 체중 (lb)",
        xStart: 2.31,
        xEnd: 12.25,
        includeZeroY: true,
    },
    "chap06-066-0": {
        xTitle: "시간 (경기)",
        xStart: 0,
        xEnd: 1.5,
        includeZeroY: true,
    },
    "chap06-101-0": {
        xTitle: "출생 체중 (lb)",
        xStart: 2,
        xEnd: 12,
        includeZeroY: true,
    },
    "chap06-105-0": {
        xTitle: "출생 체중 (lb)",
        xStart: 0.125,
        xEnd: 15.4375,
        includeZeroY: true,
    },
    "chap06-125-0": {
        xTitle: "출생 간격 (분)",
        xStart: 1,
        xEnd: 157,
        includeZeroY: true,
    },
    "chap06-134-0": {
        xTitle: "출생 간격 (분)",
        xStart: 0,
        xEnd: 160,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    "chap08-045-0": {
        xTitle: "체중 (kg)",
        xStart: 0,
        xEnd: 10,
        includeZeroY: true,
    },
    "chap08-078-0": {
        xTitle: "체중 (kg)",
        xStart: 2.21,
        xEnd: 5.26,
        includeZeroY: true,
    },
    "chap08-086-0": {
        xTitle: "표본평균 체중 (kg)",
        xStart: 3.55,
        xEnd: 3.92,
        includeZeroY: true,
    },
    coins: {
        xTitle: "절대편차 D",
        xStart: 0,
        xEnd: 40,
        includeZeroY: true,
    },
    "chap09-045": {
        xTitle: "평균 차이 절댓값 (주)",
        xStart: 0,
        xEnd: 0.2,
        includeZeroY: true,
    },
    "chap09-058": {
        xTitle: "표준편차 차이 절댓값 (주)",
        xStart: 0,
        xEnd: 0.5,
        includeZeroY: true,
    },
    "chap09-077": {
        xTitle: "상관 절댓값",
        xStart: 0,
        xEnd: 0.07,
        includeZeroY: true,
    },
    "chap09-104": {
        xTitle: "χ² 통계량",
        xStart: 0,
        xEnd: 20,
        includeZeroY: true,
    },
    mse: {
        xTitle: "절편 이동 d",
        xStart: -5,
        xEnd: 5,
        includeZeroY: true,
    },
    "chap10-080": {
        xTitle: "재표집 기울기 (g/mm)",
        xStart: 14.4,
        xEnd: 50.96,
        includeZeroY: true,
    },
    "chap10-120": {
        xTitle: "잔차 (kg)",
        xStart: -60,
        xEnd: 120,
        includeZeroY: true,
    },
    "chap10-129": {
        xTitle: "잔차 (log₁₀ kg)",
        xStart: -0.6,
        xEnd: 0.6,
        includeZeroY: true,
    },
    "chap11-118": {
        xTitle: "체중 (g)",
        xStart: 2850,
        xEnd: 4775,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    "chap11-125": {
        xTitle: "체중 (g)",
        xStart: 2850,
        xEnd: 4775,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    logistic: {
        xTitle: "체중 (g)",
        xStart: 2850,
        xEnd: 4775,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    "chap12-045-관측": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-045-추세": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-045-계절성": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-045-잔차": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    nuclear: {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    seasonal: {
        xTitle: "월",
        xKind: "month-of-year",
        showPoints: true,
        includeZeroY: false,
    },
    forecast: {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-083-관측": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-083-추세": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-083-계절성": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    "chap12-083-잔차": {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    arima: {
        xTitle: "연월",
        xKind: "year-month",
        includeZeroY: false,
    },
    marriage: {
        xTitle: "나이 (세)",
        xStart: 15,
        xEnd: 35,
        ySemantic: "Percentage",
        includeZeroY: true,
    },
    remaining: {
        xTitle: "시작 임신 주수 (주)",
        xStart: 36,
        xEnd: 43,
        showPoints: true,
        includeZeroY: true,
    },
    chi2: {
        xTitle: "χ² 통계량",
        xStart: 0,
        xEnd: 25,
        includeZeroY: true,
    },
};

const QQ_TITLES: Record<string, string> = {
    normalQQ: "아델리펭귄 체중 · 정규 Q–Q",
    "chap14-102-1": "지수분포 합 (n=1) · 정규 Q–Q",
    "chap14-102-10": "지수분포 합 (n=10) · 정규 Q–Q",
    "chap14-102-100": "지수분포 합 (n=100) · 정규 Q–Q",
    "chap14-106-1": "로그정규분포 합 (n=1) · 정규 Q–Q",
    "chap14-106-10": "로그정규분포 합 (n=10) · 정규 Q–Q",
    "chap14-106-100": "로그정규분포 합 (n=100) · 정규 Q–Q",
    "chap14-111-1": "파레토분포 합 (n=1) · 정규 Q–Q",
    "chap14-111-10": "파레토분포 합 (n=10) · 정규 Q–Q",
    "chap14-111-100": "파레토분포 합 (n=100) · 정규 Q–Q",
    "chap14-120-1": "의존 지수분포 합 (n=1) · 정규 Q–Q",
    "chap14-120-10": "의존 지수분포 합 (n=10) · 정규 Q–Q",
    "chap14-120-100": "의존 지수분포 합 (n=100) · 정규 Q–Q",
    clt1: "지수분포 표본평균 (n=1) · 정규 Q–Q",
    clt10: "지수분포 표본평균 (n=10) · 정규 Q–Q",
    clt100: "지수분포 표본평균 (n=100) · 정규 Q–Q",
};

const MONTHS_KO = [
    "1월",
    "2월",
    "3월",
    "4월",
    "5월",
    "6월",
    "7월",
    "8월",
    "9월",
    "10월",
    "11월",
    "12월",
];

function roundValue(value: number, digits = 6): number {
    const scale = 10 ** digits;
    return Math.round(value * scale) / scale;
}

function fmtSummary(value: number): string {
    if (Math.abs(value) >= 100) {
        return value.toFixed(1);
    }
    if (Math.abs(value) >= 10) {
        return value.toFixed(2);
    }
    return value.toFixed(3);
}

function addMonths(startYm: string, offset: number): string {
    const match = /^(\d{4})-(\d{2})$/u.exec(startYm);
    if (!match?.[1] || !match[2]) {
        throw new Error(`Invalid YearMonth start "${startYm}"`);
    }
    const base = Number(match[1]) * 12 + (Number(match[2]) - 1) + offset;
    const year = Math.floor(base / 12);
    const month = (base % 12) + 1;
    return `${String(year)}-${String(month).padStart(2, "0")}`;
}

function buildLineChart(key: string, raw: LineRaw): ChartAssemblyInput {
    const meta = LINE_META[key];
    if (!meta) {
        throw new Error(`Missing Think Stats line chart metadata for "${key}"`);
    }
    const yTitle = meta.yTitle ?? raw.unit ?? "값";
    const multi = raw.series.length > 1;
    const xKind = meta.xKind ?? "numeric";
    const length = raw.series[0]?.values.length ?? 0;

    const xValues: (number | string)[] = [];
    if (xKind === "year-month") {
        const start = raw.xLabels?.[0] ?? "2001-01";
        for (let i = 0; i < length; i++) {
            xValues.push(addMonths(start, i));
        }
    } else if (xKind === "month-of-year") {
        for (let i = 0; i < length; i++) {
            xValues.push(MONTHS_KO[i] ?? `${String(i + 1)}월`);
        }
    } else {
        const start = meta.xStart ?? 0;
        const end = meta.xEnd ?? Math.max(1, length - 1);
        for (let i = 0; i < length; i++) {
            const x = length > 1 ? start + ((end - start) * i) / (length - 1) : start;
            xValues.push(roundValue(x, 6));
        }
    }

    const rows: Record<string, number | string>[] = [];
    for (const [si, series] of raw.series.entries()) {
        const name = series.label ?? `시리즈 ${String(si + 1)}`;
        for (let i = 0; i < series.values.length; i++) {
            const y = series.values[i];
            const x = xValues[i];
            if (y === undefined || x === undefined) {
                continue;
            }
            if (multi) {
                rows.push({ x, y: roundValue(y, 6), series: name });
            } else {
                rows.push({ x, y: roundValue(y, 6) });
            }
        }
    }

    const xSemantic =
        meta.xSemantic ??
        (xKind === "year-month"
            ? "YearMonth"
            : xKind === "month-of-year"
                ? { semanticType: "Category", sortOrder: MONTHS_KO }
                : "Number");

    const ySemantic =
        meta.ySemantic === "Percentage"
            ? {
                semanticType: "Percentage",
                percentScale: "fraction" as const,
                intrinsicDomain: [0, 1] as [number, number],
            }
            : (meta.ySemantic ?? "Number");

    const interactions: InteractionEntry[] = [{ type: "inspect-index" }];
    if (xKind !== "month-of-year" && length > 12) {
        interactions.push({ type: "brush-zoom", options: { axes: "x" } });
    } else {
        interactions.push({ type: "click-highlight" });
    }
    if (multi) {
        interactions.push({ type: "legend-toggle" });
    }

    const updates: ChartUpdate[] = [];
    if (raw.notes && raw.notes.length > 0) {
        const ops: ChartUpdate["ops"][number][] = [];
        for (const [ni, note] of raw.notes.entries()) {
            const idx = Math.max(0, Math.min(length - 1, Math.round(note.at)));
            const noteX = xValues[idx];
            if (noteX === undefined) {
                continue;
            }
            ops.push({
                op: "set-overlay",
                name: `note-rule-${String(ni)}`,
                value: {
                    mark: "rule",
                    role: "reference",
                    layer: "under",
                    data: { values: [{ x: noteX }] },
                    encodings: { x: { field: "x" } },
                    style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                },
            });
            const primaryName = raw.series[0]?.label ?? "시리즈 1";
            ops.push({
                op: "annotate-text",
                target: {
                    select: {
                        key: multi ? { x: noteX, series: primaryName } : { x: noteX },
                    },
                },
                value: {
                    text: note.text,
                    anchor: "point",
                    highlight: "strong",
                },
            });
        }
        if (ops.length > 0) {
            updates.push({ id: "notes", ops });
        }
    }

    const chartProperties: Record<string, boolean | string> = {
        includeZero_y: meta.includeZeroY ?? (raw.yMin === 0),
        includeZero_x: false,
    };
    if (meta.showPoints) {
        chartProperties.showPoints = true;
    }

    return {
        data: { values: rows },
        semantic_types: {
            x: xSemantic,
            y: ySemantic,
            ...(multi ? { series: "Category" } : {}),
        },
        field_display_names: {
            x: meta.xTitle,
            y: yTitle,
            ...(multi ? { series: "구분" } : {}),
        },
        chart_spec: {
            chartType: "Line Chart",
            ...(meta.title ? { title: meta.title } : {}),
            encodings: {
                x: { field: "x", title: meta.xTitle },
                y: { field: "y", title: yTitle },
                ...(multi ? { color: { field: "series", title: null } } : {}),
            },
            baseSize: { width: 560, height: multi ? 290 : 265 },
            chartProperties,
        },
        interaction_spec: { interactions },
        ...(updates.length > 0 ? { updates } : {}),
    };
}

function buildScatterChart(raw: ScatterRaw): ChartAssemblyInput {
    const xTitle = raw.xLabel ?? "x";
    const yTitle = raw.yLabel ?? "y";
    const rows = raw.points.map((point) => ({
        x: roundValue(point.x, 5),
        y: roundValue(point.y, 5),
    }));
    const chartType = raw.fit ? "Regression" : "Scatter Plot";
    return {
        data: { values: rows },
        semantic_types: { x: "Number", y: "Number" },
        field_display_names: { x: xTitle, y: yTitle },
        chart_spec: {
            chartType,
            ...(raw.title ? { title: raw.title } : {}),
            encodings: {
                x: { field: "x", title: xTitle },
                y: { field: "y", title: yTitle },
            },
            baseSize: { width: 560, height: 300 },
            chartProperties: {
                includeZero_x: false,
                includeZero_y: false,
                ...(raw.fit ? {} : { opacity: 0.72 }),
            },
        },
        interaction_spec: {
            interactions: [{ type: "brush-zoom" }, { type: "click-highlight" }],
        },
    };
}

function buildFrequencyDotPlot(raw: DistributionRaw): ChartAssemblyInput {
    const samples = raw.groups[0]?.samples ?? [];
    const counts = new Map<number, number>();
    const rows: { value: string; count: number }[] = [];
    for (const sample of samples) {
        const next = (counts.get(sample) ?? 0) + 1;
        counts.set(sample, next);
        rows.push({ value: String(sample), count: next });
    }
    const order = ["1", "2", "3", "4", "5"];
    return {
        data: { values: rows },
        semantic_types: {
            value: { semanticType: "Category", sortOrder: order },
            count: "Count",
        },
        field_display_names: {
            value: "관측값",
            count: "누적 도수",
        },
        chart_spec: {
            chartType: "Scatter Plot",
            encodings: {
                x: { field: "value", title: "관측값" },
                y: { field: "count", title: "도수" },
            },
            baseSize: { width: 560, height: 185 },
            chartProperties: {
                includeZero_y: true,
            },
        },
        interaction_spec: {
            interactions: [{ type: "click-highlight" }],
        },
    };
}

function buildBoxplotChart(raw: GroupsRaw): ChartAssemblyInput {
    const rows: { group: string; value: number }[] = [];
    const order: string[] = [];
    for (const group of raw.groups) {
        order.push(group.label);
        for (const value of group.values) {
            rows.push({ group: group.label, value });
        }
    }
    const yTitle = raw.unit ?? "값";
    return {
        data: { values: rows },
        semantic_types: {
            group: { semanticType: "Category", sortOrder: order },
            value: "Number",
        },
        field_display_names: { group: "분포", value: yTitle },
        chart_spec: {
            chartType: "Boxplot",
            ...(raw.title ? { title: raw.title } : {}),
            encodings: {
                x: { field: "group", title: "분포" },
                y: { field: "value", title: yTitle },
            },
            baseSize: { width: 560, height: 260 },
            chartProperties: {
                showPoints: true,
                includeZero_y: true,
            },
        },
        interaction_spec: {
            interactions: [{ type: "click-highlight" }],
        },
    };
}

function buildHeatmapChart(raw: HeatmapRaw): ChartAssemblyInput {
    const rows: { perspective: string; size: string; probability: number }[] = [];
    for (const [r, rowLabel] of raw.rows.entries()) {
        const line = raw.values[r] ?? [];
        for (const [c, colLabel] of raw.cols.entries()) {
            rows.push({
                perspective: rowLabel,
                size: colLabel,
                probability: roundValue(line[c] ?? 0, 4),
            });
        }
    }
    return {
        data: { values: rows },
        semantic_types: {
            perspective: { semanticType: "Category", sortOrder: [...raw.rows] },
            size: { semanticType: "Range", sortOrder: [...raw.cols] },
            probability: { semanticType: "Percentage", percentScale: "fraction" },
        },
        field_display_names: {
            perspective: "관측 기준",
            size: "대표 수업 규모 (명)",
            probability: "확률",
        },
        chart_spec: {
            chartType: "Heatmap",
            encodings: {
                y: { field: "perspective", title: null },
                x: { field: "size", title: "대표 수업 규모 (명)" },
                color: { field: "probability", title: "확률" },
            },
            baseSize: { width: 560, height: 210 },
            chartProperties: {
                showValueLabels: true,
            },
        },
        interaction_spec: {
            interactions: [{ type: "click-highlight" }],
        },
    };
}

function buildEcdfChart(raw: GroupsRaw): ChartAssemblyInput {
    const group = raw.groups[0];
    if (!group) {
        throw new Error("ECDF requires at least one group");
    }
    const xTitle = raw.unit ? `${group.label} (${raw.unit})` : group.label;
    const jumps = empiricalCdf(group.values).map((point) => ({
        x: roundValue(point.x, 6),
        cdf: roundValue(point.cdf, 6),
    }));
    const small = group.values.length <= 20;
    const first = jumps[0]?.x ?? 0;
    const last = jumps[jumps.length - 1]?.x ?? 1;
    const pad = small ? Math.max(0.5, Math.round((last - first) * 0.25)) : 0;
    const rows = small
        ? [
            { x: roundValue(first - pad, 6), cdf: 0 },
            ...jumps,
            { x: roundValue(last + pad, 6), cdf: 1 },
        ]
        : jumps;
    const interactions: InteractionEntry[] = [{ type: "inspect-index" }];
    if (small) {
        interactions.push({ type: "click-highlight" });
    } else {
        interactions.push({ type: "brush-zoom", options: { axes: "x" } });
    }
    const updates: ChartUpdate[] = small
        ? [
            {
                id: "ecdf-jumps",
                ops: [
                    {
                        op: "set-overlay",
                        name: "jump-points",
                        value: {
                            mark: "point",
                            role: "observation",
                            data: { values: jumps },
                            encodings: { x: { field: "x" }, y: { field: "cdf" } },
                            style: { pointRadius: 4, opacity: 1 },
                        },
                    },
                ],
            },
        ]
        : [];
    return {
        data: { values: rows },
        semantic_types: { x: "Number", cdf: "Number" },
        field_display_names: { x: xTitle, cdf: "누적 비율" },
        chart_spec: {
            chartType: "Line Chart",
            ...(raw.title ? { title: raw.title } : {}),
            encodings: {
                x: { field: "x", title: xTitle },
                y: { field: "cdf", title: "누적 비율" },
            },
            baseSize: { width: 560, height: 270 },
            chartProperties: {
                interpolate: "step-after",
                includeZero_x: false,
                includeZero_y: true,
            },
        },
        interaction_spec: { interactions },
        ...(updates.length > 0 ? { updates } : {}),
    };
}

function buildKdeChart(raw: GroupsRaw): ChartAssemblyInput {
    const group = raw.groups[0];
    if (!group) {
        throw new Error("KDE requires at least one group");
    }
    const h = raw.bandwidth ?? 0.5;
    const curve = gaussianKde(group.values, h, 121).map((point) => ({
        x: roundValue(point.x, 5),
        density: roundValue(point.density, 6),
    }));
    const xTitle = raw.unit ?? "값";
    const obsRows = group.values.map((value) => ({ x: value, density: 0 }));
    return {
        data: { values: curve },
        semantic_types: { x: "Number", density: "Number" },
        field_display_names: { x: xTitle, density: "확률밀도" },
        chart_spec: {
            chartType: "Area Chart",
            ...(raw.title ? { title: raw.title } : {}),
            subtitle: `커널 표준편차 h = ${String(h)}`,
            encodings: {
                x: { field: "x", title: xTitle },
                y: { field: "density", title: "확률밀도" },
            },
            baseSize: { width: 560, height: 275 },
        },
        interaction_spec: {
            interactions: [
                { type: "inspect-index" },
                { type: "brush-zoom", options: { axes: "x" } },
            ],
        },
        updates: [
            {
                id: "observations",
                ops: [
                    {
                        op: "set-overlay",
                        name: "samples",
                        value: {
                            mark: "point",
                            role: "observation",
                            data: { values: obsRows },
                            encodings: { x: { field: "x" }, y: { field: "density" } },
                            style: { pointRadius: 4.5, opacity: 0.9 },
                        },
                    },
                ],
            },
        ],
    };
}

function buildIntervalChart(
    raw: IntervalRaw,
    options: { highlightCoverage?: boolean; title?: string } = {},
): ChartAssemblyInput {
    const reference = raw.reference ?? 0;
    const order = raw.estimates.map((entry) => entry.label);
    const xTitle = raw.xLabel ?? "추정값과 구간";
    const highlightCoverage = options.highlightCoverage ?? false;

    const rows = raw.estimates.map((entry) => {
        const covers = entry.low <= reference && reference <= entry.high;
        return {
            label: entry.label,
            low: roundValue(entry.low, 5),
            high: roundValue(entry.high, 5),
            estimate: roundValue(entry.estimate, 5),
            ...(highlightCoverage
                ? { status: covers ? "모평균 포함" : "모평균 미포함" }
                : {}),
        };
    });
    // Place uncovered intervals first so they take categorical slot 0 (signal accent).
    if (highlightCoverage) {
        rows.sort((a, b) => Number(a.status === "모평균 포함") - Number(b.status === "모평균 포함"));
    }

    const estimateRows = rows.map((row) => ({
        label: row.label,
        x: row.estimate,
    }));

    const interactions: InteractionEntry[] = highlightCoverage
        ? [
            { type: "click-highlight", options: { targets: ["mark", "discreteAxis"] } },
            { type: "legend-toggle" },
        ]
        : [{ type: "click-highlight" }];

    const height = Math.max(195, 110 + rows.length * 26);

    return {
        data: { values: rows },
        semantic_types: {
            label: { semanticType: "Category", sortOrder: order },
            low: "Number",
            high: "Number",
            ...(highlightCoverage
                ? {
                    status: {
                        semanticType: "Category",
                        sortOrder: ["모평균 미포함", "모평균 포함"],
                    },
                }
                : {}),
        },
        field_display_names: {
            label: "구분",
            low: xTitle,
            high: "상한",
            ...(highlightCoverage ? { status: "포함 여부" } : {}),
        },
        chart_spec: {
            chartType: "Gantt Chart",
            ...(raw.title ?? options.title ? { title: raw.title ?? options.title } : {}),
            encodings: {
                y: { field: "label", title: null },
                x: { field: "low", title: xTitle },
                x2: { field: "high" },
                ...(highlightCoverage ? { color: { field: "status", title: null } } : {}),
            },
            baseSize: { width: 560, height },
            chartProperties: {
                taskHeight: 5,
                cornerRadius: 2,
                intervalLabels: false,
                includeZero_x: false,
            },
        },
        options: {
            references: [reference],
        },
        interaction_spec: { interactions },
        updates: [
            {
                id: "interval-details",
                ops: [
                    {
                        op: "set-overlay",
                        name: "reference-line",
                        value: {
                            mark: "rule",
                            role: "reference",
                            layer: "under",
                            data: { values: [{ x: reference }] },
                            encodings: { x: { field: "x" } },
                            style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                        },
                    },
                    {
                        op: "set-overlay",
                        name: "point-estimates",
                        value: {
                            mark: "point",
                            role: "estimate",
                            data: { values: estimateRows },
                            encodings: { y: { field: "label" }, x: { field: "x" } },
                            style: { pointRadius: 4.5, opacity: 1 },
                        },
                    },
                ],
            },
        ],
    };
}

function buildAcfChart(raw: AcfRaw): ChartAssemblyInput {
    const lags = raw.lags ?? 16;
    const acf = autocorrelation(raw.values, lags).slice(1);
    const band = 1.95996398454 / Math.sqrt(raw.values.length);
    const rows = acf.map((value, index) => ({
        lag: index + 1,
        r: roundValue(value, 5),
    }));
    return {
        data: { values: rows },
        semantic_types: {
            lag: "Rank",
            r: { semanticType: "Correlation", intrinsicDomain: [-1, 1] },
        },
        field_display_names: {
            lag: "시차 (개월)",
            r: "자기상관 (ACF)",
        },
        chart_spec: {
            chartType: "Lollipop Chart",
            title: "12개월 차분 원전 자료의 자기상관함수 (ACF)",
            subtitle: `n = ${String(raw.values.length)} · 점선: 백색잡음 95% 근사 기준 (±${band.toFixed(3)})`,
            encodings: {
                x: { field: "lag", title: "시차 (개월)" },
                y: { field: "r", title: "자기상관 (ACF)" },
            },
            baseSize: { width: 560, height: 280 },
            chartProperties: {
                dotSize: 55,
            },
        },
        options: {
            references: [-band, band],
        },
        interaction_spec: {
            interactions: [{ type: "click-highlight" }],
        },
        updates: [
            {
                id: "white-noise-bands",
                ops: [
                    {
                        op: "set-overlay",
                        name: "upper-band",
                        value: {
                            mark: "rule",
                            role: "reference",
                            layer: "under",
                            data: { values: [{ r: roundValue(band, 5) }] },
                            encodings: { y: { field: "r" } },
                            style: { strokeDash: "dashed", strokeWidth: 1.4, opacity: 0.75 },
                        },
                    },
                    {
                        op: "set-overlay",
                        name: "lower-band",
                        value: {
                            mark: "rule",
                            role: "reference",
                            layer: "under",
                            data: { values: [{ r: roundValue(-band, 5) }] },
                            encodings: { y: { field: "r" } },
                            style: { strokeDash: "dashed", strokeWidth: 1.4, opacity: 0.75 },
                        },
                    },
                ],
            },
        ],
    };
}

function stepAfterSeries(
    points: readonly { time: number; value: number }[],
): { time: number; survival: number }[] {
    const out: { time: number; survival: number }[] = [];
    for (let i = 0; i < points.length; i++) {
        const curr = points[i];
        if (!curr) {
            continue;
        }
        const prev = points[i - 1];
        if (prev && curr.time !== prev.time) {
            out.push({ time: curr.time, survival: roundValue(prev.value, 5) });
        }
        out.push({ time: curr.time, survival: roundValue(curr.value, 5) });
    }
    return out;
}

function buildKaplanMeierChart(raw: KaplanMeierRaw): ChartAssemblyInput {
    const group = raw.groups[0];
    if (!group) {
        throw new Error("Kaplan-Meier requires at least one survival group");
    }
    const steps = kaplanMeier(group.observations);
    const rows = steps.map((step) => ({
        time: step.time,
        survival: roundValue(step.survival, 5),
    }));
    const upperBand = stepAfterSeries(steps.map((step) => ({ time: step.time, value: step.high })));
    const lowerBand = stepAfterSeries(steps.map((step) => ({ time: step.time, value: step.low })));
    const censoredPoints = steps
        .filter((step) => step.censored > 0)
        .map((step) => ({ time: step.time, survival: roundValue(step.survival, 5) }));

    const ops: ChartUpdate["ops"][number][] = [
        {
            op: "set-overlay",
            name: "ci-upper",
            value: {
                mark: "line",
                role: "reference",
                layer: "under",
                data: { values: upperBand },
                encodings: { x: { field: "time" }, y: { field: "survival" } },
                style: { strokeDash: "dashed", strokeWidth: 1.25, opacity: 0.75 },
            },
        },
        {
            op: "set-overlay",
            name: "ci-lower",
            value: {
                mark: "line",
                role: "reference",
                layer: "under",
                data: { values: lowerBand },
                encodings: { x: { field: "time" }, y: { field: "survival" } },
                style: { strokeDash: "dashed", strokeWidth: 1.25, opacity: 0.75 },
            },
        },
    ];
    if (censoredPoints.length > 0) {
        ops.push({
            op: "set-overlay",
            name: "censored-marks",
            value: {
                mark: "point",
                role: "censored",
                data: { values: censoredPoints },
                encodings: { x: { field: "time" }, y: { field: "survival" } },
                style: { pointRadius: 4.5, opacity: 0.95 },
            },
        });
    }

    return {
        data: { values: rows },
        semantic_types: {
            time: "Duration",
            survival: {
                semanticType: "Percentage",
                percentScale: "fraction",
                intrinsicDomain: [0, 1],
            },
        },
        field_display_names: {
            time: "경과 시간 (시간)",
            survival: "생존확률",
        },
        chart_spec: {
            chartType: "Line Chart",
            title: `${group.label} (n = ${String(group.observations.length)})`,
            subtitle: "점선: log-log Greenwood 95% 신뢰구간",
            encodings: {
                x: { field: "time", title: "경과 시간 (시간)" },
                y: { field: "survival", title: "생존확률" },
            },
            baseSize: { width: 560, height: 285 },
            chartProperties: {
                interpolate: "step-after",
                includeZero_x: true,
                includeZero_y: true,
            },
        },
        interaction_spec: {
            interactions: [
                { type: "inspect-index" },
                { type: "brush-zoom", options: { axes: "x" } },
            ],
        },
        updates: [{ id: "kaplan-meier-guides", ops }],
    };
}

function buildQQChart(key: string, raw: QQRaw): ChartAssemblyInput {
    const qq = normalQQ(raw.samples);
    const rows = qq.points.map((point) => ({
        theoretical: roundValue(point.theoretical, 5),
        sample: roundValue(point.sample, 5),
    }));
    const diagonal = [
        { theoretical: roundValue(qq.min, 5), sample: roundValue(qq.min, 5) },
        { theoretical: roundValue(qq.max, 5), sample: roundValue(qq.max, 5) },
    ];
    return {
        data: { values: rows },
        semantic_types: { theoretical: "Number", sample: "Number" },
        field_display_names: {
            theoretical: "정규 기준 분위수",
            sample: "표본 분위수",
        },
        chart_spec: {
            chartType: "Scatter Plot",
            title: QQ_TITLES[key] ?? "정규 Q–Q 그림",
            subtitle: `정규 기준 · 평균 ${fmtSummary(qq.mean)}, 표준편차 ${fmtSummary(qq.sd)}`,
            encodings: {
                x: { field: "theoretical", title: "정규 기준 분위수" },
                y: { field: "sample", title: "표본 분위수" },
            },
            baseSize: { width: 560, height: 290 },
            chartProperties: {
                opacity: 0.72,
                includeZero_x: false,
                includeZero_y: false,
            },
        },
        interaction_spec: {
            interactions: [{ type: "brush-zoom" }, { type: "click-highlight" }],
        },
        updates: [
            {
                id: "identity-line",
                ops: [
                    {
                        op: "set-overlay",
                        name: "qq-reference",
                        value: {
                            mark: "line",
                            role: "reference",
                            layer: "under",
                            data: { values: diagonal },
                            encodings: { x: { field: "theoretical" }, y: { field: "sample" } },
                            style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                        },
                    },
                ],
            },
        ],
    };
}

export type ThinkStatsChartId =
    | keyof typeof plots01to08
    | keyof typeof plots09to14;

const BUILDERS: Record<ThinkStatsChartId, () => ChartAssemblyInput> = {
    // Chapters 1–8 (plots.json)
    outlier: () => buildLineChart("outlier", plots01to08.outlier),
    frequency: () => buildFrequencyDotPlot(plots01to08.frequency),
    spread: () => buildBoxplotChart(plots01to08.spread),
    classes: () => buildHeatmapChart(plots01to08.classes),
    "small-cdf": () => buildEcdfChart(plots01to08["small-cdf"]),
    "exponential-models": () =>
        buildLineChart("exponential-models", plots01to08["exponential-models"]),
    "chap06-039-0": () => buildLineChart("chap06-039-0", plots01to08["chap06-039-0"]),
    "chap06-066-0": () => buildLineChart("chap06-066-0", plots01to08["chap06-066-0"]),
    "chap06-101-0": () => buildLineChart("chap06-101-0", plots01to08["chap06-101-0"]),
    "chap06-105-0": () => buildLineChart("chap06-105-0", plots01to08["chap06-105-0"]),
    bandwidth: () => buildKdeChart(plots01to08.bandwidth),
    "chap06-125-0": () => buildLineChart("chap06-125-0", plots01to08["chap06-125-0"]),
    "chap06-134-0": () => buildLineChart("chap06-134-0", plots01to08["chap06-134-0"]),
    "chap07-050-0-0": () => buildScatterChart(plots01to08["chap07-050-0-0"]),
    "chap07-052-0-0": () => buildScatterChart(plots01to08["chap07-052-0-0"]),
    "chap07-077-0-0": () => buildScatterChart(plots01to08["chap07-077-0-0"]),
    "chap07-077-0-1": () => buildScatterChart(plots01to08["chap07-077-0-1"]),
    "chap07-077-0-2": () => buildScatterChart(plots01to08["chap07-077-0-2"]),
    "chap07-077-0-3": () => buildScatterChart(plots01to08["chap07-077-0-3"]),
    "chap07-079-0-0": () => buildScatterChart(plots01to08["chap07-079-0-0"]),
    "chap07-079-0-1": () => buildScatterChart(plots01to08["chap07-079-0-1"]),
    "chap07-079-0-2": () => buildScatterChart(plots01to08["chap07-079-0-2"]),
    "chap07-079-0-3": () => buildScatterChart(plots01to08["chap07-079-0-3"]),
    "chap07-081-0-0": () => buildScatterChart(plots01to08["chap07-081-0-0"]),
    "chap07-081-0-1": () => buildScatterChart(plots01to08["chap07-081-0-1"]),
    "chap07-081-0-2": () => buildScatterChart(plots01to08["chap07-081-0-2"]),
    "chap08-045-0": () => buildLineChart("chap08-045-0", plots01to08["chap08-045-0"]),
    "chap08-078-0": () => buildLineChart("chap08-078-0", plots01to08["chap08-078-0"]),
    "chap08-086-0": () => buildLineChart("chap08-086-0", plots01to08["chap08-086-0"]),
    coverage: () => buildIntervalChart(plots01to08.coverage, { highlightCoverage: true }),

    // Chapters 9–14 (chapters-09-14.json)
    coins: () => buildLineChart("coins", plots09to14.coins),
    "chap09-045": () => buildLineChart("chap09-045", plots09to14["chap09-045"]),
    permutation: () => buildEcdfChart(plots09to14.permutation),
    "chap09-058": () => buildLineChart("chap09-058", plots09to14["chap09-058"]),
    "chap09-077": () => buildLineChart("chap09-077", plots09to14["chap09-077"]),
    "chap09-104": () => buildLineChart("chap09-104", plots09to14["chap09-104"]),
    leastSquares: () => buildScatterChart(plots09to14.leastSquares),
    mse: () => buildLineChart("mse", plots09to14.mse),
    "chap10-080": () => buildLineChart("chap10-080", plots09to14["chap10-080"]),
    slopes: () => buildEcdfChart(plots09to14.slopes),
    "chap10-120": () => buildLineChart("chap10-120", plots09to14["chap10-120"]),
    "chap10-129": () => buildLineChart("chap10-129", plots09to14["chap10-129"]),
    coefficients: () =>
        buildIntervalChart(plots09to14.coefficients, { title: "다중회귀 기울기와 OLS 95% 구간" }),
    control: () =>
        buildIntervalChart(plots09to14.control, { title: "산모 나이 통제에 따른 첫아이 계수 변화" }),
    "chap11-118": () => buildLineChart("chap11-118", plots09to14["chap11-118"]),
    "chap11-125": () => buildLineChart("chap11-125", plots09to14["chap11-125"]),
    logistic: () => buildLineChart("logistic", plots09to14.logistic),
    "chap12-045-관측": () => buildLineChart("chap12-045-관측", plots09to14["chap12-045-관측"]),
    "chap12-045-추세": () => buildLineChart("chap12-045-추세", plots09to14["chap12-045-추세"]),
    "chap12-045-계절성": () => buildLineChart("chap12-045-계절성", plots09to14["chap12-045-계절성"]),
    "chap12-045-잔차": () => buildLineChart("chap12-045-잔차", plots09to14["chap12-045-잔차"]),
    nuclear: () => buildLineChart("nuclear", plots09to14.nuclear),
    seasonal: () => buildLineChart("seasonal", plots09to14.seasonal),
    forecast: () => buildLineChart("forecast", plots09to14.forecast),
    "chap12-083-관측": () => buildLineChart("chap12-083-관측", plots09to14["chap12-083-관측"]),
    "chap12-083-추세": () => buildLineChart("chap12-083-추세", plots09to14["chap12-083-추세"]),
    "chap12-083-계절성": () => buildLineChart("chap12-083-계절성", plots09to14["chap12-083-계절성"]),
    "chap12-083-잔차": () => buildLineChart("chap12-083-잔차", plots09to14["chap12-083-잔차"]),
    acf: () => buildAcfChart(plots09to14.acf),
    arima: () => buildLineChart("arima", plots09to14.arima),
    bulbs: () => buildKaplanMeierChart(plots09to14.bulbs),
    marriage: () => buildLineChart("marriage", plots09to14.marriage),
    remaining: () => buildLineChart("remaining", plots09to14.remaining),
    normalQQ: () => buildQQChart("normalQQ", plots09to14.normalQQ),
    difference: () =>
        buildIntervalChart(plots09to14.difference, { title: "암수 평균 체중 차이의 90% 구간" }),
    "chap14-102-1": () => buildQQChart("chap14-102-1", plots09to14["chap14-102-1"]),
    "chap14-102-10": () => buildQQChart("chap14-102-10", plots09to14["chap14-102-10"]),
    "chap14-102-100": () => buildQQChart("chap14-102-100", plots09to14["chap14-102-100"]),
    "chap14-106-1": () => buildQQChart("chap14-106-1", plots09to14["chap14-106-1"]),
    "chap14-106-10": () => buildQQChart("chap14-106-10", plots09to14["chap14-106-10"]),
    "chap14-106-100": () => buildQQChart("chap14-106-100", plots09to14["chap14-106-100"]),
    "chap14-111-1": () => buildQQChart("chap14-111-1", plots09to14["chap14-111-1"]),
    "chap14-111-10": () => buildQQChart("chap14-111-10", plots09to14["chap14-111-10"]),
    "chap14-111-100": () => buildQQChart("chap14-111-100", plots09to14["chap14-111-100"]),
    "chap14-120-1": () => buildQQChart("chap14-120-1", plots09to14["chap14-120-1"]),
    "chap14-120-10": () => buildQQChart("chap14-120-10", plots09to14["chap14-120-10"]),
    "chap14-120-100": () => buildQQChart("chap14-120-100", plots09to14["chap14-120-100"]),
    clt1: () => buildQQChart("clt1", plots09to14.clt1),
    clt10: () => buildQQChart("clt10", plots09to14.clt10),
    clt100: () => buildQQChart("clt100", plots09to14.clt100),
    chi2: () => buildLineChart("chi2", plots09to14.chi2),
};

export const thinkStatsChartIds = Object.keys(BUILDERS) as ThinkStatsChartId[];

const cache = new Map<ThinkStatsChartId, ChartAssemblyInput>();

export function chart(id: ThinkStatsChartId): ChartAssemblyInput {
    const existing = cache.get(id);
    if (existing) {
        return existing;
    }
    const built = BUILDERS[id]();
    cache.set(id, built);
    return built;
}
