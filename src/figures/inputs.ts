/** Author inputs: closed, serializable shapes shared by the TSX components.
 * Decoders still enforce numeric ranges and relationships at build time.
 */
// Closed aliases retain JSON assignability without open index signatures.
/* eslint-disable @typescript-eslint/consistent-type-definitions */
import type { Tone } from "#src/figures/kit.ts";
import type { QueueInput } from "#src/figures/kinds/queue.ts";
import type { SceneInput } from "#src/figures/scene/model.ts";

type Titled = { title?: string };

export type FigureInputs = {
    scene: SceneInput;
    flow: {
        playback?: "stream" | "trace";
        nodes: { id: string; label: string; x: number; y: number; sub?: string; tone?: Tone }[];
        edges?: {
            from: string;
            to: string;
            rate?: number;
            drop?: number;
            label?: string;
            tone?: Tone;
        }[];
    };
    sequence: {
        actors: { id: string; label: string; sub?: string }[];
        messages: {
            from: string;
            to: string;
            label: string;
            latency?: number;
            gap?: number;
            lost?: boolean;
            retransmits?: number;
            tone?: Tone;
        }[];
        notes?: { after: number; text: string }[];
        timeoutLabel?: string;
    };
    "state-machine": {
        states: { id: string; label: string; x: number; y: number }[];
        events: { id: string; label: string; tone?: "ok" | "fail" | "timer" }[];
        transitions: {
            from: string;
            to: string;
            on: string;
            count?: number;
            label?: string;
            bend?: number;
        }[];
        inputs: { at: number; event: string }[];
        start?: string;
    };
    sort: Titled & {
        algorithm: "bubble" | "insertion" | "quick" | "merge";
        values: number[];
        step?: number;
    };
    "grid-search": Titled & { algorithm: "bfs" | "dfs" | "greedy" | "astar"; maze: string[] };
    "hash-ring": {
        scheme: "ring" | "modulo";
        servers: string[];
        add: string;
        keys: string[];
        vnodes?: number;
    };
    tree: Titled & {
        operation: "bst-insert" | "bst-search" | "heap-insert";
        values: number[];
        target?: number;
        step?: number;
    };
    gantt: Titled & {
        policy: "fcfs" | "sjf" | "rr";
        jobs: { id: string; arrive: number; burst: number }[];
        quantum?: number;
        cores?: number;
        span?: number;
    };
    memory: Titled & {
        policy: "first-fit" | "best-fit" | "worst-fit" | "next-fit";
        heap?: number;
        requests: ({ op: "alloc"; id: string; size: number } | { op: "free"; id: string })[];
    };
    "hex-editor": Titled & {
        bytes: number[];
        baseOffset?: number;
        selected?: number;
        actions?: (
            | { op: "select"; index: number; label?: string }
            | { op: "write"; index: number; value: number; label?: string }
        )[];
    };
    queue: QueueInput;
};

export type FigureKindName = keyof FigureInputs;
