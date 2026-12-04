/** Typed, data-only TSX components for reusable diagram, mechanism, and Flint chart views. */
import Figure, { type FigureProps } from "#src/components/Figure.tsx";
import type { FigureInputs, FigureKindName } from "#src/figures/inputs.ts";

export { default as FlintChart, type FlintChartProps } from "#src/components/FlintChart.tsx";

export type DiagramProps<K extends FigureKindName> = Omit<FigureProps, "kind" | "props"> & {
    props: FigureInputs[K];
};

function component<K extends FigureKindName>(kind: K) {
    return function Diagram(input: DiagramProps<K>) {
        return <Figure {...input} kind={kind} />;
    };
}

export function Scene(input: Omit<DiagramProps<"scene">, "height">) {
    return <Figure {...input} kind="scene" />;
}

export { defineScene } from "#src/figures/scene/model.ts";
export { symbolNames, symbolGroups, symbols } from "#src/figures/scene/symbols.ts";
export type { SymbolName } from "#src/figures/scene/symbols.ts";
export const Flow = component("flow");
export const Sequence = component("sequence");
export const StateMachine = component("state-machine");
export const Sort = component("sort");
export const GridSearch = component("grid-search");
export const HashRing = component("hash-ring");
export const Tree = component("tree");
export const Gantt = component("gantt");
export const Memory = component("memory");
export const HexEditor = component("hex-editor");
export const Queue = component("queue");
