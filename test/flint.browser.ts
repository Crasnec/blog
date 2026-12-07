import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Locator, type Page } from "playwright";
import { serveStaticSite } from "#root/test/helpers/static-site.ts";

const DIST = process.env.FLINT_DIST ?? "dist";
const SHOTS_DIR = process.env.FLINT_SHOTS;
const BASE = "https://template.test";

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

void test("all template Flint charts render cleanly across light, dark, and mobile widths", async () => {
    await page.setViewportSize({ width: 900, height: 1200 });
    await page.goto(`${BASE}/posts/build/flint-charts/?figure-at=1`, {
        waitUntil: "networkidle",
    });
    await page.waitForFunction(
        () => document.querySelectorAll(".figure[data-flint].is-ready").length === 6,
        undefined,
        { timeout: 30_000 },
    );
    await page.evaluate(() => document.fonts.ready);

    const stats = await page.evaluate(() => {
        const figs = [...document.querySelectorAll(".figure[data-flint]")];
        return {
            count: figs.length,
            svgs: figs.map((el) => {
                const rect = el.querySelector(".flint-stage svg.marks")?.getBoundingClientRect();
                return { w: rect?.width ?? 0, h: rect?.height ?? 0 };
            }),
            hints: figs.map(
                (el) => el.querySelector(".flint-stage")?.getAttribute("title")?.trim() ?? "",
            ),
            overflow: document.documentElement.scrollWidth > window.innerWidth,
        };
    });
    assert.equal(stats.count, 6);
    assert.equal(stats.overflow, false);
    assert.ok(stats.svgs.every((svg) => svg.w > 100 && svg.h > 50));
    assert.ok(stats.hints.every((hint) => hint.includes("reset") || hint.includes("Click")));

    if (SHOTS_DIR) {
        const names = ["line", "regression", "heatmap", "intervals", "kde", "qq"];
        for (const [index, name] of names.entries()) {
            const fig = page.locator(".figure[data-flint]").nth(index);
            await captureFigure(fig, `${SHOTS_DIR}/${name}-light.png`);
        }
        await page.evaluate(() => {
            document.documentElement.classList.add("dark");
        });
        await page.waitForFunction(
            () => document.querySelectorAll(".figure[data-flint].is-ready").length === 6,
            undefined,
            { timeout: 30_000 },
        );
        await page.waitForTimeout(150);
        for (const [index, name] of names.entries()) {
            const fig = page.locator(".figure[data-flint]").nth(index);
            await captureFigure(fig, `${SHOTS_DIR}/${name}-dark.png`);
        }
        await page.evaluate(() => {
            document.documentElement.classList.remove("dark");
        });
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE}/posts/build/flint-charts/?figure-at=1`, {
        waitUntil: "networkidle",
    });
    await page.waitForFunction(
        () => document.querySelectorAll(".figure[data-flint].is-ready").length === 6,
        undefined,
        { timeout: 30_000 },
    );
    const mobileOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert.equal(mobileOverflow, false);
    if (SHOTS_DIR) {
        await captureFigure(
            page.locator(".figure[data-flint]").nth(2),
            `${SHOTS_DIR}/heatmap-mobile390.png`,
        );
    }
});

void test("Flint interactive brush-zoom reveals Reset view and restores the chart", async () => {
    await page.setViewportSize({ width: 900, height: 1200 });
    await page.goto(`${BASE}/posts/build/flint-charts/?figure-at=1`, {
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
