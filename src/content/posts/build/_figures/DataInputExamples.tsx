/** Different domains exercise the same reusable diagram components. */
import { Sort, HashRing, GridSearch } from "#src/components/figures/index.tsx";

const measurements = [-4, -1, 2, 0, -2, 3];

export function SignedSort() {
    return (
        <Sort
            props={{
                algorithm: "merge",
                values: measurements,
            }}
            caption="The same sorting algorithm compares values above and below zero."
        />
    );
}

export function ConstantSort() {
    return (
        <Sort
            props={{
                algorithm: "quick",
                values: [0, 0, 0, 0],
            }}
            caption="All-zero input still preserves the comparison trace and final state."
        />
    );
}

export function NamedKeys() {
    return (
        <HashRing
            props={{
                scheme: "modulo",
                servers: ["node-a", "node-b"],
                add: "node-c",
                keys: ["user:42", "order:7", "cache:9", "user:108"],
            }}
            caption="Server assignments come from hashing actual key strings."
        />
    );
}

export function UnreachableMaze() {
    return (
        <GridSearch
            props={{ algorithm: "bfs", maze: ["S#G", "###", "..."] }}
            caption="Exhausting reachable cells leaves an explicit no-path result."
        />
    );
}
