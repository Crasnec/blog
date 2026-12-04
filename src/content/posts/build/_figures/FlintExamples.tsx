/** Interactive Flint chart examples for the template showcase article. */
import FlintChart from "#src/components/FlintChart.tsx";
import {
    deploymentLatencySpec,
    errorHeatmapSpec,
    kernelDensitySpec,
    normalQQSpec,
    payloadRegressionSpec,
    releaseIntervalsSpec,
} from "#src/content/posts/build/_figures/flint-specs.ts";

export function DeploymentLatencyChart() {
    return (
        <FlintChart
            spec={deploymentLatencySpec}
            caption="p99 latency spikes after deployment and recovers after rollback."
        />
    );
}

export function PayloadRegressionChart() {
    return (
        <FlintChart
            spec={payloadRegressionSpec}
            caption="Response time scales closely with request payload size."
        />
    );
}

export function ErrorHeatmapChart() {
    return (
        <FlintChart
            spec={errorHeatmapSpec}
            caption="Timeout rates peak during afternoon traffic windows."
        />
    );
}

export function ReleaseIntervalsChart() {
    return (
        <FlintChart
            spec={releaseIntervalsSpec}
            caption="Points mark mean p95 shifts; intervals crossing zero indicate no clear change."
        />
    );
}

export function KernelDensityChart() {
    return (
        <FlintChart
            spec={kernelDensitySpec}
            caption="Two clusters appear cleanly in the density curve around 2 s and 5.2 s."
        />
    );
}

export function NormalQQChart() {
    return (
        <FlintChart
            spec={normalQQSpec}
            caption="Upper-tail points lift above the reference line, revealing right skew."
        />
    );
}
