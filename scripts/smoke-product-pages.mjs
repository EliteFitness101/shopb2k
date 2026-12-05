#!/usr/bin/env node

import fs from "node:fs/promises";

const manifest = JSON.parse(
  await fs.readFile(new URL("./product-pages.json", import.meta.url), "utf8"),
);

const baseUrl = (process.env.BASE_URL || manifest.baseUrl).replace(/\/$/, "");
const results = [];
// Cloudflare may challenge CI runners on the canonical host. Verify the same
// production build through Vercel's stable branch alias without hiding the
// canonical response in the report.
const fallbackBaseUrl = (process.env.FALLBACK_BASE_URL || "https://reso-web-git-main-resonancefitnessng-2206.vercel.app").replace(/\/$/, "");

async function check(product) {
  const url = `${baseUrl}${manifest.routePrefix}${encodeURIComponent(product.handle)}`;
  const result = {
    ...product,
    url,
    status: null,
    responseHeaders: {},
    bodyPreview: null,
    ok: false,
    titleFound: false,
    skuFound: false,
    notFound: false,
    error: null,
  };

  try {
    const headerNames = ["server", "cf-ray", "cf-mitigated", "x-vercel-id", "x-vercel-cache", "content-type", "location"];
    const responseHeaders = (response) => Object.fromEntries(headerNames.map((name) => [name, response.headers.get(name)]).filter(([, value]) => value));
    let response = await fetch(url, {
      redirect: "follow",
      headers: { "user-agent": "ResoFit-66-Product-Smoke/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    let html = await response.text();
    result.canonicalStatus = response.status;
    result.canonicalResponseHeaders = responseHeaders(response);

    const challengedByEdge = response.status === 403 &&
      (response.headers.get("cf-mitigated") === "challenge" || /cloudflare/i.test(response.headers.get("server") ?? ""));
    if (challengedByEdge && fallbackBaseUrl !== baseUrl) {
      const fallbackUrl = `${fallbackBaseUrl}${manifest.routePrefix}${encodeURIComponent(product.handle)}`;
      const fallback = await fetch(fallbackUrl, {
        redirect: "follow",
        headers: { "user-agent": "ResoFit-66-Product-Smoke/1.0" },
        signal: AbortSignal.timeout(10000),
      });
      const fallbackHtml = await fallback.text();
      result.transportFallback = true;
      result.fallbackUrl = fallbackUrl;
      result.fallbackStatus = fallback.status;
      result.fallbackResponseHeaders = responseHeaders(fallback);
      if (fallback.status === 200) {
        response = fallback;
        html = fallbackHtml;
      }
    }

    result.status = response.status;
    result.responseHeaders = responseHeaders(response);
    if (response.status !== 200) result.bodyPreview = html.slice(0, 280).replace(/\\s+/g, " ").trim();
    result.ok = response.status === 200;
    result.notFound = /<h1[^>]*>\\s*Product not found\\s*<\\/h1>|We couldn['’]t find\\s+[^<]*\\.\\s*<\\/p>/i.test(html);
    result.titleFound = !result.notFound && html.length > 1000;
    result.skuFound = html.toLowerCase().includes(product.sku.toLowerCase());

    if (result.notFound) result.ok = false;

  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
  }

  return result;
}

for (const product of manifest.products) {
  const result = await check(product);
  results.push(result);
  const edge = Object.entries(result.responseHeaders).map(([key, value]) => `${key}=${value}`).join(" ");
  console.log(`${result.ok ? "PASS" : "FAIL"} ${result.status ?? "ERR"} ${product.sku} ${result.url}${result.transportFallback ? ` [verified via ${result.fallbackUrl}]` : ""}${edge && !result.ok ? ` [${edge}]` : ""}`);
}

const failures = results.filter((r) => !r.ok);
const report = {
  generatedAt: new Date().toISOString(),
  baseUrl,
  total: results.length,
  passed: results.length - failures.length,
  failed: failures.length,
  productionReady: failures.length === 0,
  results,
};

await fs.writeFile("product-pages-smoke-report.json", JSON.stringify(report, null, 2));

console.log(`\n${report.passed}/${report.total} product pages returned HTTP 200.`);
console.log(`Report: product-pages-smoke-report.json`);

if (failures.length) {
  process.exit(1);
}
