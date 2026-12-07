import { createFileRoute } from "@tanstack/react-router";

// Keep one canonical Shopify HMAC verifier and fulfillment writer.
// This route is retained for legacy Shopify Admin destinations and forwards the
// untouched request body + signed Shopify headers to the production Edge Function.
const SHOPIFY_WEBHOOK_RECEIVER =
  "https://vbqjvmnhdtdhmeeudqnn.supabase.co/functions/v1/shopify-order-webhook";

const SHOPIFY_HEADERS = [
  "x-shopify-hmac-sha256",
  "x-shopify-shop-domain",
  "x-shopify-topic",
  "x-shopify-webhook-id",
  "x-shopify-api-version",
] as const;

export const Route = createFileRoute("/api/webhooks/shopify/orders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const headers = new Headers({
          "content-type": request.headers.get("content-type") ?? "application/json",
        });

        for (const name of SHOPIFY_HEADERS) {
          const value = request.headers.get(name);
          if (value) headers.set(name, value);
        }

        try {
          const upstream = await fetch(SHOPIFY_WEBHOOK_RECEIVER, {
            method: "POST",
            headers,
            body: rawBody,
            cache: "no-store",
            redirect: "manual",
          });
          const responseBody = await upstream.text();
          return new Response(responseBody, {
            status: upstream.status,
            headers: {
              "content-type": upstream.headers.get("content-type") ?? "application/json",
              "cache-control": "no-store",
            },
          });
        } catch (error) {
          console.error("Shopify webhook forwarding failed", String(error));
          return Response.json(
            { ok: false, error: "shopify_webhook_receiver_unavailable" },
            { status: 502, headers: { "cache-control": "no-store" } },
          );
        }
      },
    },
  },
});
