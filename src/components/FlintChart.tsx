/**
 * Server-rendered TSX entry point for Flint interactive charts.
 * Validates and compiles each spec with Vega-Lite at build time; the browser
 * lazily mounts the interactive surface via `src/figures/flint/runtime.ts`.
 */
import type { CSSProperties } from "react";
import { t } from "#src/strings.ts";
import { light } from "#src/utils/palette.ts";
import { prepareFlintChart, type FlintChartProps } from "#src/figures/flint/prepare.ts";
import { buildFlintTheme, DEFAULT_LIGHT_PALETTE } from "#src/figures/flint/theme.ts";

export type { FlintChartProps } from "#src/figures/flint/prepare.ts";

const serverTheme = buildFlintTheme({
    ...DEFAULT_LIGHT_PALETTE,
    ...light,
    dark: false,
});

export default function FlintChart(input: FlintChartProps) {
    const model = prepareFlintChart(input, serverTheme);
    const style: CSSProperties & { "--figure-height": string } = {
        "--figure-height": `${String(model.height)}px`,
    };
    return (
        <figure
            className="figure flint-figure"
            data-flint={model.chartType}
            data-fixed-height={model.fixedHeight ? "" : undefined}
            style={style}
        >
            <div className="flint-stage" role="img" aria-label={model.description} />
            <script
                type="application/json"
                className="flint-spec"
                dangerouslySetInnerHTML={{ __html: model.serialized }}
            />
            {(Boolean(input.caption) || model.hasInteractive) && (
                <figcaption>
                    <div className="flint-caption-text">
                        {input.caption && <span>{input.caption}</span>}
                        {model.hint && <span className="flint-hint">{model.hint}</span>}
                    </div>
                    {model.hasInteractive && (
                        <button className="flint-reset btn" type="button" hidden>
                            {t("figure.reset")}
                        </button>
                    )}
                </figcaption>
            )}
        </figure>
    );
}
