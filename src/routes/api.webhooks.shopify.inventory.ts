import { createFileRoute } from "@tanstack/react-router";
import { getShopifyWebhookSecret, verifyShopifyWebhook } from "@/lib/shopify-webhook";
import {
  normalizeShopifyDomain,
  persistShopifyWebhookEvent,
  verifyShopifyStore,
} from "@/lib/shopify-webhook-ingress";

export const Route = createFileRoute("/api/webhooks/shopify/inventory")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rawBody = await request.text();
        const secret = getShopifyWebhookSecret();
        const signature = request.headers.get("x-shopify-hmac-sha256");

        if (!secret || !verifyShopifyWebhook(rawBody, signature, secret)) {
          return new Response("Unauthorized", { status: 401 });
        }
        if (!verifyShopifyStore(request)) {
          return new Response("Shop mismatch", { status: 401 });
        }

        const topic = (request.headers.get("x-shopify-topic") ?? "").toLowerCase();
        if (topic !== "inventory_levels/update") {
          return Response.json({ ok: false, error: "Unsupported webhook topic" }, { status: 400 });
        }

        return persistShopifyWebhookEvent({
          rawBody,
          topic,
          shopDomain: normalizeShopifyDomain(request.headers.get("x-shopify-shop-domain") ?? ""),
          webhookId: request.headers.get("x-shopify-webhook-id"),
        });
      },
    },
  },
});
