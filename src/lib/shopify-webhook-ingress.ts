import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL =
  process.env.SUPABASE_URL ??
  process.env.VITE_SUPABASE_URL ??
  "https://vbqjvmnhdtdhmeeudqnn.supabase.co";
const SERVICE_ROLE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;

export function normalizeShopifyDomain(value: string) {
  return value.replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
}

export function verifyShopifyStore(request: Request): boolean {
  const configuredStore = normalizeShopifyDomain(
    process.env.SHOPIFY_STORE_DOMAIN ?? "w7hm0i-8w.myshopify.com",
  );
  const receivedStore = normalizeShopifyDomain(
    request.headers.get("x-shopify-shop-domain") ?? "",
  );
  return Boolean(receivedStore && receivedStore === configuredStore);
}

export async function persistShopifyWebhookEvent(input: {
  rawBody: string;
  topic: string;
  shopDomain: string;
  webhookId: string | null;
}): Promise<Response> {
  if (!SERVICE_ROLE) {
    return Response.json(
      { ok: false, error: "Webhook persistence is not configured" },
      { status: 503 },
    );
  }

  if (!input.webhookId) {
    return Response.json(
      { ok: false, error: "Missing Shopify webhook delivery ID" },
      { status: 400 },
    );
  }

  let payload: unknown;
  try {
    payload = JSON.parse(input.rawBody);
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from("shopify_webhook_events")
    .upsert(
      {
        shop_domain: input.shopDomain,
        webhook_id: input.webhookId,
        topic: input.topic,
        payload,
      },
      { onConflict: "shop_domain,webhook_id", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Shopify webhook event persistence failed", {
      topic: input.topic,
      message: error.message,
    });
    return Response.json(
      { ok: false, error: "Webhook event persistence failed" },
      { status: 500 },
    );
  }

  return Response.json({
    ok: true,
    topic: input.topic,
    persisted: Boolean(data?.id),
    duplicate: !data?.id,
  });
}
