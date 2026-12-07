import assert from "node:assert/strict";
import { test } from "node:test";
import { validateChart } from "flint-chart/validate";
import { assembleVegaLite } from "flint-chart/vegalite";
import {
    kernelDensitySpec,
    templateFlintSpecs,
} from "#src/content/posts/build/_figures/flint-specs.ts";
import { prepareFlintChart } from "#src/figures/flint/prepare.ts";
import {
    autocorrelation,
    empiricalCdf,
    gaussianKde,
    kaplanMeier,
    normalCdf,
    normalQQ,
    normalQuantile,
    quantile,
} from "#src/figures/flint/stats.ts";
import {
    buildFlintTheme,
    DEFAULT_LIGHT_PALETTE,
    mixHex,
    themeFlintUpdates,
} from "#src/figures/flint/theme.ts";
import { isJsonObject, parseJson } from "#src/utils/json.ts";

void test("all template Flint chart examples compile cleanly in light and dark modes", () => {
    assert.equal(templateFlintSpecs.length, 6);
    const lightTheme = buildFlintTheme(DEFAULT_LIGHT_PALETTE);
    const darkTheme = buildFlintTheme({
        ...DEFAULT_LIGHT_PALETTE,
        bg: "#0f0f0f",
        surface: "#000000",
        ink: "#fcfcfc",
        inkMuted: "#ababab",
        rule: "#fcfcfc",
        accent: "#ff7a3d",
        accentSoft: "#362f00",
        dark: true,
    });

    for (const [index, spec] of templateFlintSpecs.entries()) {
        const lightValidation = validateChart({ ...spec, theme_spec: lightTheme }, "vegalite");
        assert.equal(lightValidation.valid, true, `example ${String(index)} light valid`);
        assert.deepEqual(lightValidation.errors, [], `example ${String(index)} light errors`);
        assert.deepEqual(lightValidation.warnings, [], `example ${String(index)} light warnings`);

        const darkValidation = validateChart({ ...spec, theme_spec: darkTheme }, "vegalite");
        assert.equal(darkValidation.valid, true, `example ${String(index)} dark valid`);
        assert.deepEqual(darkValidation.errors, [], `example ${String(index)} dark errors`);

        const prepared = prepareFlintChart({ spec }, lightTheme);
        assert.ok(prepared.height >= 140, `example ${String(index)} height`);
        assert.ok(!prepared.serialized.includes("<"), `example ${String(index)} escapes HTML`);
        assert.equal(prepared.hasInteractive, true, `example ${String(index)} has interactions`);
    }
});

void test("prepareFlintChart rejects invalid heights, bad chart types, and broken overlays", () => {
    const valid = templateFlintSpecs[0];
    assert.ok(valid);
    assert.throws(() => prepareFlintChart({ spec: valid, height: 0 }), /positive finite/u);
    assert.throws(() => prepareFlintChart({ spec: valid, height: -10 }), /positive finite/u);
    assert.throws(
        () =>
            prepareFlintChart({
                spec: {
                    ...valid,
                    chart_spec: { ...valid.chart_spec, chartType: "Nonexistent Chart" },
                },
            }),
        /failed validation/u,
    );
    assert.throws(
        () =>
            prepareFlintChart({
                spec: {
                    ...valid,
                    updates: [
                        {
                            id: "bad-overlay",
                            ops: [
                                {
                                    op: "set-overlay",
                                    name: "broken-rule",
                                    value: {
                                        mark: "rule",
                                        role: "reference",
                                        data: { values: [{ x: 10, x2: 20, y: 1 }] },
                                        encodings: {
                                            x: { field: "x" },
                                            x2: { field: "x2" },
                                            y: { field: "y" },
                                        },
                                    },
                                },
                            ],
                        },
                    ],
                },
            }),
        /update_not_applied/u,
    );
});

void test("Flint theme helper mixes sRGB hex colours and styles dark lollipop connectors", () => {
    assert.equal(mixHex("#000000", "#ffffff", 0.5), "#808080");
    assert.equal(mixHex("#fff", "#000", 0), "#ffffff");
    const light = buildFlintTheme(DEFAULT_LIGHT_PALETTE);
    const dark = buildFlintTheme({
        ...DEFAULT_LIGHT_PALETTE,
        bg: "#211f1d",
        ink: "#e3e0dd",
        dark: true,
    });
    assert.equal(light.ink?.surface?.canvas, "#ffffff");
    assert.equal(dark.ink?.surface?.canvas, "#211f1d");
    assert.equal(dark.marks?.connector?.presence, "full");

    const parsed = parseJson(
        JSON.stringify(
            assembleVegaLite({
                data: { values: [{ lag: 1, r: 0.5 }, { lag: 2, r: -0.3 }] },
                semantic_types: { lag: "Rank", r: "Correlation" },
                chart_spec: {
                    chartType: "Lollipop Chart",
                    encodings: { x: { field: "lag" }, y: { field: "r" } },
                },
                theme_spec: dark,
            }),
        ),
    );
    const layers = isJsonObject(parsed) && Array.isArray(parsed.layer) ? parsed.layer : [];
    const firstLayer = layers[0];
    const stemMark =
        firstLayer !== undefined && isJsonObject(firstLayer) && isJsonObject(firstLayer.mark)
            ? firstLayer.mark
            : null;
    assert.ok(
        typeof stemMark?.color === "string" && stemMark.color !== "#000000",
        `Dark lollipop stems must receive light connector ink, got ${JSON.stringify(stemMark?.color)}`,
    );

    const themed = themeFlintUpdates(kernelDensitySpec.updates, DEFAULT_LIGHT_PALETTE);
    const firstOp = themed?.[0]?.ops[0];
    const overlayValue = firstOp && "value" in firstOp ? firstOp.value : null;
    assert.ok(overlayValue && "mark" in overlayValue && overlayValue.style?.fill);
    assert.notEqual(overlayValue.style.fill, "#4c78a8");
});

void test("statistical helpers compute exact KDE, ECDF, QQ, ACF, and Kaplan-Meier values", () => {
    assert.deepEqual(empiricalCdf([5, 2, 1, 2, 3]), [
        { x: 1, cdf: 0.2 },
        { x: 2, cdf: 0.6 },
        { x: 3, cdf: 0.8 },
        { x: 5, cdf: 1 },
    ]);
    assert.equal(quantile([1, 2, 2, 3, 5], 0.5), 2);
    assert.ok(Math.abs(normalCdf(1.95996398454) - 0.975) < 1e-6);
    assert.ok(Math.abs(normalQuantile(0.975) - 1.959964) < 1e-4);

    const curve = gaussianKde([1, 2, 2, 3, 5], 0.5, 401);
    let area = 0;
    for (let i = 1; i < curve.length; i++) {
        const prev = curve[i - 1];
        const curr = curve[i];
        if (prev && curr) {
            area += ((prev.density + curr.density) / 2) * (curr.x - prev.x);
        }
    }
    assert.ok(area > 0.99 && area <= 1.01, `KDE integral was ${String(area)}`);

    const qq = normalQQ([1, 2, 3, 4, 5, 6, 7, 8]);
    assert.equal(qq.points.length, 8);
    assert.ok(qq.min <= qq.max);

    const acf = autocorrelation([1, -1, 1, -1, 1, -1, 1, -1], 2);
    assert.equal(acf[0], 1);
    assert.ok((acf[1] ?? 0) < 0);
    assert.ok((acf[2] ?? 0) > 0);

    const km = kaplanMeier([
        { time: 10, event: true },
        { time: 10, event: false },
        { time: 20, event: true },
        { time: 30, event: false },
    ]);
    assert.equal(km[1]?.survival, 0.75);
    assert.equal(km[2]?.survival, 0.375);
    assert.equal(km[3]?.survival, 0.375);
    assert.equal(km[3].censored, 1);
});
