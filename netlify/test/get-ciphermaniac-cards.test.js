import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { handler } from "../functions/get-ciphermaniac-cards.js";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe("get-ciphermaniac-cards", () => {
  it("returns trimmed card entries with CDN cache headers", async () => {
    globalThis.fetch = async url => {
      if (String(url).includes("ciphermaniac.com/cards")) {
        return new Response('{"online":"/releases/v1/online/2026-12-24"}', { status: 200 });
      }
      return new Response(
        JSON.stringify({
          items: [
            {
              name: "Fezandipiti ex",
              set: "SFA",
              number: "038",
              pct: 79.6,
              dist: [{ copies: 1, percent: 100 }],
              category: "pokemon",
              extraField: "ignored",
            },
          ],
        }),
        { status: 200 }
      );
    };

    const result = await handler();
    assert.equal(result.statusCode, 200);
    assert.match(result.headers["Cache-Control"], /s-maxage=3600/);
    const body = JSON.parse(result.body);
    assert.equal(body.length, 1);
    assert.equal(body[0].name, "Fezandipiti ex");
    assert.equal("extraField" in body[0], false);
  });

  it("returns 502 when release path is missing", async () => {
    globalThis.fetch = async () => new Response("<html>no release</html>", { status: 200 });
    const result = await handler();
    assert.equal(result.statusCode, 502);
  });
});
