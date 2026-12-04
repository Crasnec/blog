/**
 * Pure statistical helpers used at build time to prepare Think Stats chart data
 * for Flint (exact Gaussian KDE, normal Q-Q quantiles, biased ACF, and
 * Kaplan-Meier survival curves with log-log Greenwood 95% bands).
 */

export function mean(values: readonly number[]): number {
    if (values.length === 0) {
        return 0;
    }
    let total = 0;
    for (const value of values) {
        total += value;
    }
    return total / values.length;
}

export function variance(values: readonly number[]): number {
    if (values.length < 2) {
        return 0;
    }
    const avg = mean(values);
    let total = 0;
    for (const value of values) {
        total += (value - avg) ** 2;
    }
    return total / (values.length - 1);
}

/** R-7 / NumPy linear sample quantile. Input must be sorted ascending. */
export function quantile(sorted: readonly number[], probability: number): number {
    if (
        sorted.length === 0 ||
        probability < 0 ||
        probability > 1 ||
        !Number.isFinite(probability)
    ) {
        throw new Error("quantile needs a nonempty sample and a probability in [0, 1]");
    }
    const index = (sorted.length - 1) * probability;
    const lo = Math.floor(index);
    const a = sorted[lo] ?? 0;
    const b = sorted[Math.min(lo + 1, sorted.length - 1)] ?? a;
    return a + (b - a) * (index - lo);
}

/** Standard normal CDF via Abramowitz-Stegun 7.1.26 (absolute error < 1e-7). */
export function normalCdf(z: number): number {
    const x = Math.abs(z) / Math.sqrt(2);
    const t = 1 / (1 + 0.3275911 * x);
    const erf =
        1 -
        ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
            0.254829592) *
            t *
            Math.exp(-x * x);
    return (1 + (z < 0 ? -erf : erf)) / 2;
}

/** Invert the standard normal CDF by bisection for plotting positions in (0, 1). */
export function normalQuantile(probability: number): number {
    if (!(probability > 0 && probability < 1)) {
        throw new Error("normal quantile probability must be between 0 and 1");
    }
    let lo = -9;
    let hi = 9;
    for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (normalCdf(mid) < probability) {
            lo = mid;
        } else {
            hi = mid;
        }
    }
    return (lo + hi) / 2;
}

export interface EcdfPoint {
    x: number;
    cdf: number;
}

/** Exact empirical CDF at each unique sorted value, `F(x) = P(X <= x)`. */
export function empiricalCdf(values: readonly number[]): EcdfPoint[] {
    if (values.length === 0) {
        return [];
    }
    const sorted = [...values].sort((a, b) => a - b);
    const n = sorted.length;
    const points: EcdfPoint[] = [];
    for (let i = 0; i < n; ) {
        const value = sorted[i] ?? 0;
        while (i + 1 < n && sorted[i + 1] === value) {
            i++;
        }
        points.push({ x: value, cdf: (i + 1) / n });
        i++;
    }
    return points;
}

export interface QQResult {
    points: { theoretical: number; sample: number }[];
    mean: number;
    sd: number;
    min: number;
    max: number;
}

/**
 * Sample quantiles against a fitted normal reference in sample units, using
 * Hazen plotting positions `(i + 0.5) / n` (capped at 300 points).
 */
export function normalQQ(samples: readonly number[]): QQResult {
    const sorted = [...samples].sort((a, b) => a - b);
    const avg = mean(sorted);
    const sd = Math.sqrt(variance(sorted));
    if (sd === 0) {
        throw new Error("normal Q-Q plot requires non-constant samples");
    }
    const count = Math.min(300, sorted.length);
    const points = Array.from({ length: count }, (_, i) => {
        const at = (i + 0.5) / count;
        return {
            theoretical: avg + sd * normalQuantile(at),
            sample: quantile(sorted, at),
        };
    });
    const all = points.flatMap((point) => [point.theoretical, point.sample]);
    return {
        points,
        mean: avg,
        sd,
        min: Math.min(...all),
        max: Math.max(...all),
    };
}

/** Exact Gaussian KDE evaluated on a uniform grid spanning `±3h` past the data. */
export function gaussianKde(
    values: readonly number[],
    bandwidth: number,
    count = 121,
): { x: number; density: number }[] {
    const lo = Math.min(...values) - 3 * bandwidth;
    const hi = Math.max(...values) + 3 * bandwidth;
    const factor = values.length * bandwidth * Math.sqrt(2 * Math.PI);
    return Array.from({ length: count }, (_, i) => {
        const x = lo + ((hi - lo) * i) / (count - 1);
        let sum = 0;
        for (const value of values) {
            sum += Math.exp(-0.5 * ((x - value) / bandwidth) ** 2);
        }
        return { x, density: sum / factor };
    });
}

/** Biased autocorrelation using one common sum-of-squares denominator. */
export function autocorrelation(values: readonly number[], maxLag: number): number[] {
    const avg = mean(values);
    const centered = values.map((value) => value - avg);
    let denominator = 0;
    for (const value of centered) {
        denominator += value * value;
    }
    if (denominator === 0) {
        throw new Error("autocorrelation is undefined for a constant series");
    }
    return Array.from({ length: maxLag + 1 }, (_, lag) => {
        let numerator = 0;
        for (let i = lag; i < centered.length; i++) {
            numerator += (centered[i] ?? 0) * (centered[i - lag] ?? 0);
        }
        return numerator / denominator;
    });
}

export interface SurvivalObservation {
    time: number;
    event: boolean;
}

export interface KaplanMeierStep {
    time: number;
    survival: number;
    low: number;
    high: number;
    risk: number;
    events: number;
    censored: number;
}

/**
 * Events precede censor removals at tied timestamps; pointwise 95% confidence
 * intervals use the log-log Greenwood formula.
 */
export function kaplanMeier(data: readonly SurvivalObservation[]): KaplanMeierStep[] {
    const sorted = [...data].sort((a, b) => a.time - b.time);
    let risk = sorted.length;
    let survival = 1;
    let greenwood = 0;
    const steps: KaplanMeierStep[] = [
        { time: 0, survival: 1, low: 1, high: 1, risk, events: 0, censored: 0 },
    ];
    for (let i = 0; i < sorted.length; ) {
        const time = sorted[i]?.time ?? 0;
        let events = 0;
        let censored = 0;
        do {
            if (sorted[i]?.event) {
                events++;
            } else {
                censored++;
            }
            i++;
        } while (sorted[i]?.time === time);
        survival *= 1 - events / risk;
        if (events > 0 && risk > events) {
            greenwood += events / (risk * (risk - events));
        }
        let low = survival;
        let high = survival;
        if (survival > 0 && survival < 1) {
            const transformed = Math.log(-Math.log(survival));
            const se = Math.sqrt(greenwood) / Math.abs(Math.log(survival));
            low = Math.exp(-Math.exp(transformed + 1.95996398454 * se));
            high = Math.exp(-Math.exp(transformed - 1.95996398454 * se));
        }
        steps.push({ time, survival, low, high, risk, events, censored });
        risk -= events + censored;
    }
    return steps;
}
