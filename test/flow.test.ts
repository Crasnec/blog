import assert from "node:assert/strict";
import { test } from "node:test";
import { traceFlow } from "#src/figures/models/flow.ts";
import flow from "#src/figures/kinds/flow.ts";

void test("one flow token crosses edges in order and holds each reached node", () => {
    const seen: number[] = [];
    let previousReached = 0;
    let pauses = 0;
    for (let tick = 0; tick <= 800; tick++) {
        const state = traceFlow(3, tick / 100);
        assert.ok(state.reached >= previousReached);
        previousReached = state.reached;
        if (state.edge !== undefined) {
            assert.equal(state.edge, state.reached);
            assert.ok(state.progress >= 0 && state.progress < 1);
            if (seen.at(-1) !== state.edge) {
                seen.push(state.edge);
            }
        } else if (state.reached > 0 && state.reached < 3) {
            pauses++;
        }
    }
    assert.deepEqual(seen, [0, 1, 2]);
    assert.ok(pauses > 0);
    assert.deepEqual(traceFlow(3, 8), { edge: undefined, progress: 1, reached: 3 });
    assert.deepEqual(traceFlow(3, 0), { edge: undefined, progress: 0, reached: 0 });
});

void test("traces finish for every supported path length and reject invalid timelines", () => {
    for (let count = 1; count <= 16; count++) {
        assert.equal(traceFlow(count, 8).reached, count);
        for (let step = 0; step <= 80; step++) {
            const state = traceFlow(count, step / 10);
            assert.ok(state.reached >= 0 && state.reached <= count);
        }
    }
    for (const count of [0, -1, 1.5, 17, Infinity]) {
        assert.throws(() => traceFlow(count, 1));
    }
    for (const time of [-1, NaN, Infinity]) {
        assert.throws(() => traceFlow(3, time));
    }
});

void test("flow decoding accepts streams and validates single-request paths", () => {
    const nodes = [
        { id: "a", label: "A", x: 0, y: 0 },
        { id: "b", label: "B", x: 1, y: 0 },
        { id: "c", label: "C", x: 1, y: 1 },
    ];
    const edges = [
        { from: "a", to: "b" },
        { from: "b", to: "c" },
    ];
    assert.doesNotThrow(() => flow.bind({ nodes, edges }));
    assert.doesNotThrow(() => flow.bind({ nodes, edges, playback: "trace" }));
    assert.doesNotThrow(() => flow.bind({ nodes, edges: [], playback: "stream" }));
    assert.throws(() => flow.bind({ nodes, edges: [], playback: "trace" }), /1 to 16/u);
    assert.throws(() => flow.bind({ nodes, edges, playback: "other" }), /playback/u);
    assert.throws(
        () => flow.bind({ nodes, playback: "trace", edges: [...edges].reverse() }),
        /connected/u,
    );
    assert.throws(
        () => flow.bind({ nodes, playback: "trace", edges: [{ from: "a", to: "b", drop: 0.1 }] }),
        /drop/u,
    );
});
