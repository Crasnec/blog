/** Pure Flint chart specifications for the template showcase article. */
import type { ChartAssemblyInput } from "flint-chart/core";
import { gaussianKde, normalQQ } from "#src/figures/flint/stats.ts";

const latencySeries = [
    { minute: 0, p99: 180, p50: 60 },
    { minute: 5, p99: 175, p50: 58 },
    { minute: 10, p99: 190, p50: 62 },
    { minute: 15, p99: 185, p50: 61 },
    { minute: 20, p99: 182, p50: 60 },
    { minute: 25, p99: 640, p50: 95 },
    { minute: 30, p99: 720, p50: 110 },
    { minute: 35, p99: 690, p50: 104 },
    { minute: 40, p99: 300, p50: 70 },
    { minute: 45, p99: 190, p50: 62 },
    { minute: 50, p99: 185, p50: 60 },
    { minute: 55, p99: 180, p50: 59 },
    { minute: 60, p99: 178, p50: 60 },
];

export const deploymentLatencySpec: ChartAssemblyInput = {
    data: {
        values: latencySeries.flatMap((row) => [
            { minute: row.minute, latency: row.p99, series: "p99" },
            { minute: row.minute, latency: row.p50, series: "p50" },
        ]),
    },
    semantic_types: {
        minute: "Duration",
        latency: "Number",
        series: { semanticType: "Category", sortOrder: ["p99", "p50"] },
    },
    field_display_names: {
        minute: "Elapsed minutes",
        latency: "Latency (ms)",
        series: "Percentile",
    },
    chart_spec: {
        chartType: "Line Chart",
        title: "API latency across deployment and rollback",
        encodings: {
            x: { field: "minute", title: "Elapsed minutes" },
            y: { field: "latency", title: "Latency (ms)" },
            color: { field: "series", title: null },
        },
        baseSize: { width: 560, height: 280 },
        chartProperties: {
            includeZero_y: true,
            includeZero_x: true,
        },
    },
    interaction_spec: {
        interactions: [
            { type: "inspect-index" },
            { type: "brush-zoom", options: { axes: "x" } },
            { type: "legend-toggle" },
        ],
    },
    updates: [
        {
            id: "deploy-events",
            ops: [
                {
                    op: "set-overlay",
                    name: "deploy-rule",
                    value: {
                        mark: "rule",
                        role: "reference",
                        layer: "under",
                        data: { values: [{ minute: 25 }] },
                        encodings: { x: { field: "minute" } },
                        style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                    },
                },
                {
                    op: "annotate-text",
                    target: { select: { key: { minute: 25, series: "p99" } } },
                    value: { text: "Deploy v2.3", anchor: "point", highlight: "strong" },
                },
                {
                    op: "set-overlay",
                    name: "rollback-rule",
                    value: {
                        mark: "rule",
                        role: "reference",
                        layer: "under",
                        data: { values: [{ minute: 40 }] },
                        encodings: { x: { field: "minute" } },
                        style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                    },
                },
                {
                    op: "annotate-text",
                    target: { select: { key: { minute: 40, series: "p99" } } },
                    value: { text: "Rollback", anchor: "point", highlight: "strong" },
                },
            ],
        },
    ],
};

export const payloadRegressionSpec: ChartAssemblyInput = {
    data: {
        values: [
            { payload: 8, latency: 41 },
            { payload: 12, latency: 48 },
            { payload: 16, latency: 52 },
            { payload: 21, latency: 63 },
            { payload: 24, latency: 58 },
            { payload: 30, latency: 74 },
            { payload: 35, latency: 79 },
            { payload: 42, latency: 91 },
            { payload: 48, latency: 96 },
            { payload: 54, latency: 112 },
            { payload: 60, latency: 118 },
            { payload: 68, latency: 131 },
            { payload: 75, latency: 144 },
            { payload: 84, latency: 156 },
            { payload: 92, latency: 171 },
            { payload: 100, latency: 184 },
        ],
    },
    semantic_types: { payload: "Number", latency: "Number" },
    field_display_names: { payload: "Payload (KB)", latency: "Response time (ms)" },
    chart_spec: {
        chartType: "Regression",
        title: "Response time by request payload",
        encodings: {
            x: { field: "payload", title: "Payload (KB)" },
            y: { field: "latency", title: "Response time (ms)" },
        },
        baseSize: { width: 560, height: 280 },
        chartProperties: {
            includeZero_x: false,
            includeZero_y: false,
        },
    },
    interaction_spec: {
        interactions: [{ type: "brush-zoom" }, { type: "click-highlight" }],
    },
};

const heatmapServices = ["Gateway", "Billing", "Search"];
const heatmapHours = ["00h", "04h", "08h", "12h", "16h", "20h"];
const heatmapGrid = [
    [0.02, 0.01, 0.05, 0.11, 0.09, 0.04],
    [0.01, 0.01, 0.03, 0.08, 0.14, 0.06],
    [0.03, 0.02, 0.09, 0.19, 0.22, 0.12],
];

export const errorHeatmapSpec: ChartAssemblyInput = {
    data: {
        values: heatmapServices.flatMap((service, r) =>
            heatmapHours.map((hour, c) => ({
                service,
                hour,
                rate: heatmapGrid[r]?.[c] ?? 0,
            })),
        ),
    },
    semantic_types: {
        service: { semanticType: "Category", sortOrder: heatmapServices },
        hour: { semanticType: "Category", sortOrder: heatmapHours },
        rate: { semanticType: "Percentage", percentScale: "fraction" },
    },
    field_display_names: {
        service: "Service",
        hour: "UTC hour",
        rate: "Timeout rate",
    },
    chart_spec: {
        chartType: "Heatmap",
        title: "Timeout rate by service and hour",
        encodings: {
            y: { field: "service", title: null },
            x: { field: "hour", title: "UTC hour" },
            color: { field: "rate", title: "Timeout rate" },
        },
        baseSize: { width: 560, height: 220 },
        chartProperties: {
            showValueLabels: true,
        },
    },
    interaction_spec: {
        interactions: [{ type: "click-highlight" }],
    },
};

const releaseIntervals = [
    { service: "Cache proxy", low: -18, estimate: -11, high: -4, status: "Faster" },
    { service: "Auth API", low: -9, estimate: -3, high: 3, status: "No clear shift" },
    { service: "Checkout", low: -22, estimate: -15, high: -8, status: "Faster" },
    { service: "Search index", low: 2, estimate: 9, high: 16, status: "Slower" },
];

export const releaseIntervalsSpec: ChartAssemblyInput = {
    data: { values: releaseIntervals },
    semantic_types: {
        service: {
            semanticType: "Category",
            sortOrder: releaseIntervals.map((item) => item.service),
        },
        low: "Number",
        high: "Number",
        status: {
            semanticType: "Category",
            sortOrder: ["Faster", "No clear shift", "Slower"],
        },
    },
    field_display_names: {
        service: "Service",
        low: "p95 delta (ms)",
        high: "Upper bound",
        status: "Outcome",
    },
    chart_spec: {
        chartType: "Gantt Chart",
        title: "95% confidence intervals for p95 latency change",
        encodings: {
            y: { field: "service", title: null },
            x: { field: "low", title: "p95 delta (ms)" },
            x2: { field: "high" },
            color: { field: "status", title: null },
        },
        baseSize: { width: 560, height: 230 },
        chartProperties: {
            taskHeight: 5,
            cornerRadius: 2,
            intervalLabels: false,
            includeZero_x: true,
        },
    },
    options: {
        references: [0],
    },
    interaction_spec: {
        interactions: [
            { type: "click-highlight", options: { targets: ["mark", "discreteAxis"] } },
            { type: "legend-toggle" },
        ],
    },
    updates: [
        {
            id: "interval-reference",
            ops: [
                {
                    op: "set-overlay",
                    name: "zero-line",
                    value: {
                        mark: "rule",
                        role: "reference",
                        layer: "under",
                        data: { values: [{ x: 0 }] },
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
                        data: {
                            values: releaseIntervals.map((item) => ({
                                service: item.service,
                                x: item.estimate,
                            })),
                        },
                        encodings: { y: { field: "service" }, x: { field: "x" } },
                        style: { pointRadius: 4.5, opacity: 1 },
                    },
                },
            ],
        },
    ],
};

const kdeObservations = [1.2, 1.8, 2.0, 2.1, 2.4, 2.6, 4.9, 5.2, 5.4];
const kdeCurve = gaussianKde(kdeObservations, 0.45, 121).map((point) => ({
    x: Math.round(point.x * 1e5) / 1e5,
    density: Math.round(point.density * 1e6) / 1e6,
}));

export const kernelDensitySpec: ChartAssemblyInput = {
    data: { values: kdeCurve },
    semantic_types: { x: "Number", density: "Number" },
    field_display_names: { x: "Duration (s)", density: "Density" },
    chart_spec: {
        chartType: "Area Chart",
        title: "Bimodal Gaussian kernel density estimate",
        subtitle: "Bandwidth h = 0.45 s with underlying observations",
        encodings: {
            x: { field: "x", title: "Duration (s)" },
            y: { field: "density", title: "Density" },
        },
        baseSize: { width: 560, height: 265 },
    },
    interaction_spec: {
        interactions: [
            { type: "inspect-index" },
            { type: "brush-zoom", options: { axes: "x" } },
        ],
    },
    updates: [
        {
            id: "kde-samples",
            ops: [
                {
                    op: "set-overlay",
                    name: "samples",
                    value: {
                        mark: "point",
                        role: "observation",
                        data: {
                            values: kdeObservations.map((value) => ({ x: value, density: 0 })),
                        },
                        encodings: { x: { field: "x" }, y: { field: "density" } },
                        style: { pointRadius: 4.5, opacity: 0.9 },
                    },
                },
            ],
        },
    ],
};

const qqSamples = [
    18.2, 19.1, 19.6, 20.0, 20.4, 20.9, 21.1, 21.3, 21.8, 22.0, 22.4, 22.7, 23.1, 23.8, 24.5,
    26.9, 28.4,
];
const qq = normalQQ(qqSamples);

export const normalQQSpec: ChartAssemblyInput = {
    data: {
        values: qq.points.map((point) => ({
            theoretical: Math.round(point.theoretical * 1e4) / 1e4,
            sample: Math.round(point.sample * 1e4) / 1e4,
        })),
    },
    semantic_types: { theoretical: "Number", sample: "Number" },
    field_display_names: {
        theoretical: "Normal reference quantile",
        sample: "Sample quantile",
    },
    chart_spec: {
        chartType: "Scatter Plot",
        title: "Normal Q–Q diagnostic",
        subtitle: `Reference normal · mean ${qq.mean.toFixed(2)}, SD ${qq.sd.toFixed(2)}`,
        encodings: {
            x: { field: "theoretical", title: "Normal reference quantile" },
            y: { field: "sample", title: "Sample quantile" },
        },
        baseSize: { width: 560, height: 270 },
        chartProperties: {
            opacity: 0.78,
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
                        data: {
                            values: [
                                { theoretical: qq.min, sample: qq.min },
                                { theoretical: qq.max, sample: qq.max },
                            ],
                        },
                        encodings: { x: { field: "theoretical" }, y: { field: "sample" } },
                        style: { strokeDash: "dashed", strokeWidth: 1.5, opacity: 0.75 },
                    },
                },
            ],
        },
    ],
};

export const templateFlintSpecs: readonly ChartAssemblyInput[] = [
    deploymentLatencySpec,
    payloadRegressionSpec,
    errorHeatmapSpec,
    releaseIntervalsSpec,
    kernelDensitySpec,
    normalQQSpec,
];
