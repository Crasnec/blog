/** A single token traverses ordered edges, pausing at each intermediate node. */
export function traceFlow(edgeCount: number, time: number) {
    if (!Number.isInteger(edgeCount) || edgeCount < 1 || edgeCount > 16) {
        throw new Error("A flow trace needs 1 to 16 edges");
    }
    if (!Number.isFinite(time) || time < 0) {
        throw new Error("Flow trace time must be finite and nonnegative");
    }
    const start = 0.6;
    const end = 7.2;
    const pause = 0.2;
    const travel = (end - start - pause * (edgeCount - 1)) / edgeCount;
    for (let edge = 0; edge < edgeCount; edge++) {
        const leave = start + edge * (travel + pause);
        if (time < leave) {
            return { edge: undefined, progress: 0, reached: edge };
        }
        if (time < leave + travel) {
            return { edge, progress: (time - leave) / travel, reached: edge };
        }
    }
    return { edge: undefined, progress: 1, reached: edgeCount };
}
