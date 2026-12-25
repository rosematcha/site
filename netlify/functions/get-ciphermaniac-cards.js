// netlify/functions/get-ciphermaniac-cards.js
// Reads Ciphermaniac's latest online release card usage stats, cached at the CDN for an hour.

const KEEP = ["name", "set", "number", "pct", "dist", "category"];
const KEPT = 40;
const RELEASE_PATTERN = /"online":"(\/releases\/v1\/online\/[^"]+)"/;

function jsonResponse(statusCode, payload, headers = {}) {
  return {
    statusCode,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(payload),
  };
}

export async function handler() {
  try {
    const pageRes = await fetch("https://ciphermaniac.com/cards", {
      headers: { "User-Agent": "rosematcha.com/1.0" },
    });
    if (!pageRes.ok) {
      return jsonResponse(502, { error: "Failed to read Ciphermaniac cards page." });
    }
    const html = await pageRes.text();
    const match = RELEASE_PATTERN.exec(html);
    if (!match) {
      return jsonResponse(502, { error: "Could not find latest Ciphermaniac release." });
    }

    const masterRes = await fetch(`https://r2.ciphermaniac.com${match[1]}/master.json`, {
      headers: { "User-Agent": "rosematcha.com/1.0" },
    });
    if (!masterRes.ok) {
      return jsonResponse(502, { error: "Failed to read Ciphermaniac card data." });
    }

    const master = await masterRes.json();
    const items = Array.isArray(master?.items) ? master.items.slice(0, KEPT) : [];
    const cards = items.map(item => {
      const picked = {};
      for (const key of KEEP) {
        picked[key] = item[key];
      }
      return picked;
    });

    return jsonResponse(200, cards, {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    });
  } catch (error) {
    console.error("Error fetching Ciphermaniac cards:", error);
    return jsonResponse(500, { error: "Internal error fetching card data." });
  }
}
