/** Post-specific data and captions; all drawing uses reusable typed components. */
import { Flow, Queue, type DiagramProps } from "#src/components/figures/index.tsx";
import type { FigureInputs } from "#src/figures/inputs.ts";

const serviceFlowData = {
    nodes: [
        {
            id: "client",
            label: "Client",
            x: 0,
            y: 0.5,
        },
        {
            id: "api",
            label: "API",
            sub: "pool 32",
            x: 0.42,
            y: 0.5,
        },
        {
            id: "cache",
            label: "Redis",
            x: 1,
            y: 0.1,
        },
        {
            id: "db",
            label: "Postgres",
            sub: "slow",
            x: 1,
            y: 0.9,
            tone: "warn",
        },
    ],
    edges: [
        {
            from: "client",
            to: "api",
            rate: 3,
        },
        {
            from: "api",
            to: "cache",
            rate: 1.8,
        },
        {
            from: "api",
            to: "db",
            rate: 1.2,
            drop: 0.35,
            label: "timeout 2s",
        },
    ],
} satisfies FigureInputs["flow"];

const workerQueuesData = {
    servers: 2,
    arrivals: [0, 0, 0, 1, 1, 2],
    services: [8, 1, 1, 1, 1, 1],
    policies: [
        {
            policy: "per-server",
            label: "Dedicated queues",
        },
        {
            policy: "shared",
            label: "Shared queue",
        },
    ],
    unit: "s",
    entryLabel: "Arrivals",
    doneLabel: "Done",
    waitingLabel: "Waiting",
    highlight: {
        index: 0,
        label: "Long job",
    },
} satisfies FigureInputs["queue"];

export function ServiceFlow(input: Partial<DiagramProps<"flow">>) {
    return (
        <Flow
            props={serviceFlowData}
            caption="The slow database causes one third of outgoing API requests to time out in this model."
            {...input}
        />
    );
}

export function WorkerQueues(input: Partial<DiagramProps<"queue">>) {
    return (
        <Queue
            props={workerQueuesData}
            caption="Both policies process the same jobs; summaries report waits in the original time unit."
            {...input}
        />
    );
}
