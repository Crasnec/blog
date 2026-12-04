import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Locator, type Page } from "playwright";
import { serveStaticSite } from "#root/test/helpers/static-site.ts";

const DIST = process.env.FLINT_DIST ?? "dist";
const SHOTS_DIR = process.env.FLINT_SHOTS;
const BASE = "https://blog.test";

const THINK_STATS_POSTS = [
    ["think-stats-01", 1],
    ["think-stats-02", 2],
    ["think-stats-03", 1],
    ["think-stats-04", 1],
    ["think-stats-05", 1],
    ["think-stats-06", 7],
    ["think-stats-07", 13],
    ["think-stats-08", 4],
    ["think-stats-09", 6],
    ["think-stats-10", 6],
    ["think-stats-11", 5],
    ["think-stats-12", 13],
    ["think-stats-13", 3],
    ["think-stats-14", 18],
] as const;

const REPRESENTATIVE_SHOTS = [
    { post: "think-stats-01", index: 0, name: "ch01-outlier-line" },
    { post: "think-stats-02", index: 0, name: "ch02-frequency-dot" },
    { post: "think-stats-02", index: 1, name: "ch02-spread-boxplot" },
    { post: "think-stats-03", index: 0, name: "ch03-classes-heatmap" },
    { post: "think-stats-04", index: 0, name: "ch04-small-ecdf" },
    { post: "think-stats-06", index: 3, name: "ch06-kde-vs-normal" },
    { post: "think-stats-06", index: 4, name: "ch06-bandwidth-kde" },
    { post: "think-stats-07", index: 0, name: "ch07-piat-sat-scatter" },
    { post: "think-stats-08", index: 1, name: "ch08-penguin-note-line" },
    { post: "think-stats-08", index: 3, name: "ch08-coverage-interval" },
    { post: "think-stats-10", index: 0, name: "ch10-ols-regression" },
    { post: "think-stats-11", index: 0, name: "ch11-forest-coefficients" },
    { post: "think-stats-12", index: 4, name: "ch12-nuclear-timeseries" },
    { post: "think-stats-12", index: 11, name: "ch12-acf-lollipop" },
    { post: "think-stats-12", index: 12, name: "ch12-arima-4series" },
    { post: "think-stats-13", index: 0, name: "ch13-bulbs-kaplan-meier" },
    { post: "think-stats-14", index: 0, name: "ch14-normal-qq" },
] as const;

let browser: Browser | undefined;
let page: Page;
const errors: string[] = [];

before(async () => {
    if (SHOTS_DIR) {
        await rm(SHOTS_DIR, { recursive: true, force: true });
        await mkdir(SHOTS_DIR, { recursive: true });
    }
    browser = await chromium.launch();
    page = await browser.newPage({
        viewport: { width: 900, height: 1200 },
        deviceScaleFactor: 2,
        reducedMotion: "reduce",
    });
    await serveStaticSite(page.context(), DIST, BASE);
    page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
    page.on("console", (message) => {
        if (message.type() === "error") {
            errors.push(`console.error: ${message.text()}`);
        }
    });
});

after(async () => {
    await browser?.close();
    assert.deepEqual(errors, []);
});

async function captureFigure(fig: Locator, path: string): Promise<void> {
    await page.evaluate(() => {
        for (const el of document.querySelectorAll<HTMLElement>(
            "astro-dev-toolbar, .back-to-top, #back-to-top",
        )) {
            el.style.visibility = "hidden";
        }
    });
    await fig.evaluate((el) => {
        el.scrollIntoView({ behavior: "instant", block: "center" });
    });
    await page.evaluate(
        () =>
            new Promise<void>((resolve) => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        resolve();
                    });
                });
            }),
    );
    await fig.screenshot({ path });
}

void test("all 81 Think Stats Flint charts render cleanly across light and dark modes", async () => {
    let totalCharts = 0;

    for (const [slug, expected] of THINK_STATS_POSTS) {
        await page.setViewportSize({ width: 900, height: 1200 });
        await page.goto(`${BASE}/posts/statistics/${slug}/?figure-at=1`, {
            waitUntil: "networkidle",
        });
        await page.waitForFunction(
            (n) => document.querySelectorAll(".figure[data-flint].is-ready").length === n,
            expected,
            { timeout: 30_000 },
        );
        await page.evaluate(() => document.fonts.ready);

        const stats = await page.evaluate(() => {
            const figs = [...document.querySelectorAll(".figure[data-flint]")];
            const svgs = figs.map((el) => {
                const svg = el.querySelector(".flint-stage svg.marks");
                const rect = svg?.getBoundingClientRect();
                return {
                    type: el.getAttribute("data-flint"),
                    w: rect?.width ?? 0,
                    h: rect?.height ?? 0,
                };
            });
            return {
                count: figs.length,
                svgs,
                overflow: document.documentElement.scrollWidth > window.innerWidth,
            };
        });
        assert.equal(stats.count, expected, `${slug} chart count`);
        assert.equal(stats.overflow, false, `${slug} desktop horizontal overflow`);
        for (const svg of stats.svgs) {
            assert.ok(svg.w > 100 && svg.h > 50, `${slug} invalid SVG: ${JSON.stringify(svg)}`);
        }
        totalCharts += stats.count;

        const matching = REPRESENTATIVE_SHOTS.filter((shot) => shot.post === slug);
        if (SHOTS_DIR && matching.length > 0) {
            for (const shot of matching) {
                const fig = page.locator(".figure[data-flint]").nth(shot.index);
                await captureFigure(fig, `${SHOTS_DIR}/${shot.name}-light.png`);
            }
            await page.evaluate(() => {
                document.documentElement.classList.add("dark");
            });
            await page.waitForFunction(
                (n) => document.querySelectorAll(".figure[data-flint].is-ready").length === n,
                expected,
                { timeout: 30_000 },
            );
            await page.waitForTimeout(150);
            for (const shot of matching) {
                const fig = page.locator(".figure[data-flint]").nth(shot.index);
                await captureFigure(fig, `${SHOTS_DIR}/${shot.name}-dark.png`);
            }
            await page.evaluate(() => {
                document.documentElement.classList.remove("dark");
            });
        }
    }

    assert.equal(totalCharts, 81);
});

void test("Flint charts adapt cleanly to 390px phone width with no horizontal overflow", async () => {
    const mobileShots = [
        { post: "think-stats-03", index: 0, name: "ch03-classes-heatmap" },
        { post: "think-stats-08", index: 3, name: "ch08-coverage-interval" },
        { post: "think-stats-12", index: 12, name: "ch12-arima-4series" },
        { post: "think-stats-13", index: 0, name: "ch13-bulbs-kaplan-meier" },
        { post: "think-stats-14", index: 0, name: "ch14-normal-qq" },
    ] as const;

    await page.setViewportSize({ width: 390, height: 844 });
    for (const shot of mobileShots) {
        const expected = THINK_STATS_POSTS.find(([slug]) => slug === shot.post)?.[1] ?? 1;
        await page.goto(`${BASE}/posts/statistics/${shot.post}/?figure-at=1`, {
            waitUntil: "networkidle",
        });
        await page.waitForFunction(
            (n) => document.querySelectorAll(".figure[data-flint].is-ready").length === n,
            expected,
            { timeout: 30_000 },
        );
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
        );
        assert.equal(overflow, false, `${shot.post} 390px horizontal overflow`);
        if (SHOTS_DIR) {
            const fig = page.locator(".figure[data-flint]").nth(shot.index);
            await captureFigure(fig, `${SHOTS_DIR}/${shot.name}-mobile390.png`);
        }
    }
});

void test("Flint interactive brush-zoom reveals the reset button and restores the view", async () => {
    await page.setViewportSize({ width: 900, height: 1200 });
    await page.goto(`${BASE}/posts/statistics/think-stats-01/?figure-at=1`, {
        waitUntil: "networkidle",
    });
    const fig = page.locator(".figure[data-flint].is-ready").first();
    await fig.waitFor({ timeout: 20_000 });
    await fig.scrollIntoViewIfNeeded();
    const box = await fig.locator(".flint-stage svg.marks").boundingBox();
    assert.ok(box, "Missing SVG bounding box");

    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, { steps: 8 });
    await page.mouse.up();

    const reset = fig.locator(".flint-reset");
    await reset.waitFor({ state: "visible", timeout: 5_000 });
    await reset.click();
    await reset.waitFor({ state: "hidden", timeout: 5_000 });
});

void test("Backend Flow and Sequence animated figures remain intact alongside Flint", async () => {
    await page.setViewportSize({ width: 900, height: 1200 });
    await page.goto(`${BASE}/posts/backend/01-request-journey/?figure-at=1`, {
        waitUntil: "networkidle",
    });
    await page.waitForFunction(
        () => document.querySelectorAll(".figure[data-figure].is-ready").length === 3,
        undefined,
        { timeout: 15_000 },
    );
});
