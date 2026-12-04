import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { setTimeout as delay } from "node:timers/promises";

const products = [{ id: "p-1", name: "Notebook", price: 12000, stock: 10 }];
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT must be an integer between 0 and 65535");
}

/**
 * @param {import("node:http").ServerResponse} response
 * @param {number} status
 * @param {{ products: typeof products } | { error: string }} body
 */
function sendJson(response, status, body) {
    response.writeHead(status, {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store",
    });
    response.end(JSON.stringify(body));
}

/**
 * @param {import("node:http").IncomingMessage} request
 * @param {import("node:http").ServerResponse} response
 * @param {string} requestId
 */
async function handleRequest(request, response, requestId) {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/api/products") {
        sendJson(response, 404, { error: "NOT_FOUND" });
        return;
    }
    if (request.method !== "GET") {
        response.setHeader("allow", "GET");
        sendJson(response, 405, { error: "METHOD_NOT_ALLOWED" });
        return;
    }

    const delayMs = Number(url.searchParams.get("delay") ?? 0);
    if (!Number.isInteger(delayMs) || delayMs < 0 || delayMs > 5000) {
        sendJson(response, 400, { error: "DELAY_MUST_BE_0_TO_5000_MS" });
        return;
    }

    console.log(JSON.stringify({ event: "repository.started", requestId }));
    await delay(delayMs);
    if (url.searchParams.get("fail") === "1") {
        throw new Error("Injected repository failure");
    }
    console.log(JSON.stringify({ event: "repository.completed", requestId }));
    if (!response.destroyed) {
        sendJson(response, 200, { products });
    }
}

/**
 * @param {import("node:http").IncomingMessage} request
 * @param {import("node:http").ServerResponse} response
 * @param {string} requestId
 */
async function respond(request, response, requestId) {
    try {
        await handleRequest(request, response, requestId);
    } catch (error) {
        console.error(JSON.stringify({
            event: "request.failed",
            requestId,
            reason: error instanceof Error ? error.message : String(error),
        }));
        if (!response.destroyed) {
            sendJson(response, 503, { error: "PRODUCTS_UNAVAILABLE" });
        }
    }
}

const server = createServer((request, response) => {
    const requestId = randomUUID();
    const started = performance.now();
    response.setHeader("x-request-id", requestId);

    console.log(JSON.stringify({
        event: "request.received",
        requestId,
        method: request.method,
        target: request.url,
    }));
    response.on("finish", () => {
        console.log(JSON.stringify({
            event: "response.finished",
            requestId,
            status: response.statusCode,
            elapsedMs: Number((performance.now() - started).toFixed(1)),
        }));
    });
    response.on("close", () => {
        if (!response.writableFinished) {
            console.log(JSON.stringify({ event: "response.closed_early", requestId }));
        }
    });

    void respond(request, response, requestId);
});

server.listen(port, "127.0.0.1", () => {
    const address = server.address();
    if (address && typeof address !== "string") {
        console.log(`Listening on http://127.0.0.1:${String(address.port)}`);
    }
});
