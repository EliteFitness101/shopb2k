import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publishableKeys = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}");
// These are public client keys (never service-role credentials). Keep them aligned
// with Supabase project API keys so the website's anonymous assessment can call this
// intentionally public, catalog-only recommendation endpoint after key rotation.
const projectPublicKeys = [
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZicWp2bW5oZHRkaG1lZXVkcW5uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU3Mjc5NTQsImV4cCI6MjA5MTMwMzk1NH0.Zaldp7-KWijxUXqNTXeFAeqEYVYeK5DOJ5xB690k3Yg",
  "sb_publishable_fu_Y3KQipfuomFQyd3zNtA_rG9XpOfG",
];
const allowedKeys = new Set<string>([
  ...Object.values(publishableKeys).filter((v): v is string => typeof v === "string"),
  Deno.env.get("SUPABASE_ANON_KEY") ?? "",
  Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "",
  ...projectPublicKeys,
].filter(Boolean));
const db = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "private, max-age=15" },
});

function authorized(req: Request) {
  const api = req.headers.get("apikey");
  if (api && allowedKeys.has(api)) return true;
  const bearer = req.headers.get("authorization")?.match(/^Bearer\\s+(.+)$/i)?.[1];
  return Boolean(bearer && allowedKeys.has(bearer));
}

const norm = (v: unknown) => String(v ?? "").trim().toLowerCase();
const terms = (v: unknown) => norm(v).split(/[^a-z0-9]+/).filter((x) => x.length > 2);

function scoreProduct(p: any, ctx: any, performance: any) {
  const hay = [p.title, p.body_html, p.product_type, p.vendor, ...(p.tags ?? [])].filter(Boolean).join(" ").toLowerCase();
  const queryTerms = terms(ctx.query);
  const goalTerms = terms(ctx.goal);
  const interestTerms = terms(ctx.interests);
  const matched = (xs: string[]) => xs.reduce((n, x) => n + (hay.includes(x) ? 1 : 0), 0);
  let score = matched(queryTerms) * 20 + matched(goalTerms) * 14 + matched(interestTerms) * 10;
  if (ctx.product_type && norm(p.product_type) === norm(ctx.product_type)) score += 18;
  if (ctx.gender && hay.includes(norm(ctx.gender))) score += 4;
  if (ctx.location && hay.includes(norm(ctx.location))) score += 3;
  const price = Number(p.variant_price ?? 0);
  const budget = norm(ctx.budget_tier);
  if (budget === "entry" && price > 0) score += price <= 25000 ? 8 : -4;
  if (budget === "standard" && price > 0) score += price <= 100000 ? 6 : 0;
  if (budget === "premium" && price > 0) score += price >= 50000 ? 7 : 0;
  if (Number(p.variant_inventory_qty ?? 0) <= 0) score -= 100;
  const perf = performance?.[p.id];
  score += Math.min(20, Number(perf?.recommendation_weight ?? 0) / 5);
  score += Math.min(10, Number(perf?.conversion_score ?? 0) / 10);
  return Math.max(0, Math.min(100, score));
}

function groupBySku(rows: any[]) {
  const grouped = new Map<string, any[]>();
  for (const row of rows ?? []) {
    const sku = String(row.sku ?? "").trim();
    if (!sku) continue;
    const current = grouped.get(sku) ?? [];
    current.push(row);
    grouped.set(sku, current);
  }
  return grouped;
}

function shopifySnapshotStatus(manifest: any, product: any, snapshot: any, skuRows: any[]) {
  if (!manifest?.shopify_product_id) return { status: "no_manifest_product_link" };
  if (!manifest?.shopify_variant_id) return { status: "manifest_product_link_without_variant_id" };
  const skuProductIds = [...new Set((skuRows ?? []).map((row) => String(row.shopify_product_id ?? "")).filter(Boolean))];
  if (skuProductIds.length > 1) {
    return { status: "ambiguous_sku_across_shopify_products", product_id_count: skuProductIds.length };
  }
  if (skuProductIds.length === 1 && skuProductIds[0] !== String(manifest.shopify_product_id)) {
    return { status: "sku_maps_to_different_shopify_product" };
  }
  if (!snapshot) return { status: "manifest_link_snapshot_missing" };
  if (snapshot.registry_mapping_status === "duplicate_sku_archived_conflict") {
    return { status: "duplicate_sku_archived_conflict", last_synced_at: snapshot.last_synced_at ?? null };
  }
  if (snapshot.registry_mapping_status !== "mapped") {
    return { status: "snapshot_present_unmapped", last_synced_at: snapshot.last_synced_at ?? null };
  }
  const variants = Array.isArray(snapshot.raw_payload?.variants) ? snapshot.raw_payload.variants : [];
  const variant = variants.find((item: any) => String(item.id ?? "") === String(manifest.shopify_variant_id));
  if (!variant) return { status: "manifest_variant_not_in_snapshot", last_synced_at: snapshot.last_synced_at ?? null };
  if (String(variant.sku ?? "").trim() !== String(product.sku ?? "").trim()) {
    return { status: "variant_sku_conflict", last_synced_at: snapshot.last_synced_at ?? null };
  }
  const lastSynced = snapshot.last_synced_at ? new Date(snapshot.last_synced_at).toISOString() : null;
  const fresh = lastSynced !== null && Date.now() - Date.parse(lastSynced) <= 7 * 24 * 60 * 60 * 1000;
  return {
    status: fresh ? "snapshot_confirmed_variant_match" : "stale_snapshot_unverified",
    last_synced_at: lastSynced,
    variant_id_present: true,
    variant_sku_match: true,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "GET" && req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  if (!authorized(req)) return json({ error: "Unauthorized" }, 401);

  try {
    const url = new URL(req.url);
    let input: any = Object.fromEntries(url.searchParams.entries());
    if (req.method === "POST") input = { ...input, ...(await req.json().catch(() => ({}))) };

    const userId = input.user_id ? String(input.user_id) : null;
    let state: any = null;
    let prefs: any = null;
    if (userId) {
      const [s, p] = await Promise.all([
        db.from("resofit_member_states").select("*").eq("user_id", userId).maybeSingle(),
        db.from("customer_preferences").select("*").eq("user_id", userId).maybeSingle(),
      ]);
      state = s.data ?? null;
      prefs = p.data ?? null;
    }

    const ctx = {
      query: input.query ?? input.q ?? "",
      goal: input.goal ?? state?.primary_objective ?? prefs?.goal ?? "",
      interests: input.interests ?? "",
      gender: input.gender ?? state?.gender ?? prefs?.gender ?? "",
      budget_tier: input.budget_tier ?? state?.budget_tier ?? "",
      location: input.location ?? state?.location ?? "",
      product_type: input.product_type ?? "",
    };

    const { data: products, error } = await db
      .from("products")
      .select("id,sku,handle,title,body_html,vendor,product_type,tags,published,variant_price,variant_inventory_qty,image_src")
      .eq("published", true)
      .gt("variant_inventory_qty", 0)
      .limit(1000);
    if (error) throw error;

    const ids = (products ?? []).map((p: any) => p.id);
    const performance: Record<string, any> = {};
    if (ids.length) {
      const { data: intel } = await db
        .from("product_intelligence")
        .select("product_id,recommendation_weight,conversion_score,performance_score,lifecycle")
        .in("product_id", ids);
      for (const row of intel ?? []) performance[row.product_id] = row;
    }

    const ranked = (products ?? [])
      .map((p: any) => ({ ...p, recommendation_score: scoreProduct(p, ctx, performance) }))
      .sort((a: any, b: any) => b.recommendation_score - a.recommendation_score)
      .slice(0, Math.min(Number(input.limit ?? 6), 12));

    // Canonical media and identity reconciliation are read-only. SKU is unique
    // in public.products; uncertain manifest and Shopify links are surfaced as
    // states, never silently repaired or used as checkout identifiers.
    const rankedSkus = [...new Set(ranked.map((p: any) => String(p.sku ?? "").trim()).filter(Boolean))];
    const [assetResult, manifestResult] = rankedSkus.length
      ? await Promise.all([
          db.from("resofit_catalog_assets")
            .select("product_id,sku,handle,role,canonical_url,alt_text,image_position")
            .in("sku", rankedSkus)
            .eq("web_ready", true)
            .not("canonical_url", "is", null)
            .order("image_position", { ascending: true, nullsFirst: false }),
          db.from("resofit_catalog_manifest")
            .select("sku,handle,resolved_product_id,reconciliation_status,resolved_asset_state,storefront_eligible,shopify_product_id,shopify_variant_id")
            .in("sku", rankedSkus),
        ])
      : [{ data: [], error: null }, { data: [], error: null }];
    if (assetResult.error) throw new Error("Canonical media registry lookup failed");
    if (manifestResult.error) throw new Error("Canonical manifest lookup failed");

    const manifestsBySku = groupBySku(manifestResult.data ?? []);
    const manifestProductIds = [...new Set((manifestResult.data ?? []).map((row: any) => String(row.shopify_product_id ?? "")).filter(Boolean))];
    const [snapshotByProductResult, snapshotBySkuResult] = await Promise.all([
      manifestProductIds.length
        ? db.from("resofit_shopify_product_source_snapshot")
            .select("shopify_product_id,last_synced_at,registry_mapping_status,raw_payload")
            .in("shopify_product_id", manifestProductIds)
        : Promise.resolve({ data: [], error: null }),
      rankedSkus.length
        ? db.from("resofit_shopify_product_source_snapshot")
            .select("sku,shopify_product_id")
            .in("sku", rankedSkus)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (snapshotByProductResult.error) throw new Error("Shopify product snapshot lookup failed");
    if (snapshotBySkuResult.error) throw new Error("Shopify SKU collision lookup failed");

    const assetsBySku = groupBySku(assetResult.data ?? []);
    const snapshotsBySku = groupBySku(snapshotBySkuResult.data ?? []);
    const snapshotsByProductId = new Map((snapshotByProductResult.data ?? []).map((row: any) => [String(row.shopify_product_id), row]));

    const recommendations = ranked.map((p: any) => {
      const productAssets = (assetsBySku.get(String(p.sku ?? "").trim()) ?? [])
        .filter((asset: any) => asset.product_id === p.id || !asset.product_id)
        .sort((a: any, b: any) => {
          const order: Record<string, number> = { hero: 0, lifestyle: 1, detail: 2, "gallery-01": 3, "gallery-02": 4, "gallery-03": 5 };
          return (order[String(a.role ?? "").toLowerCase()] ?? 99) - (order[String(b.role ?? "").toLowerCase()] ?? 99)
            || Number(a.image_position ?? 999) - Number(b.image_position ?? 999);
        });
      const manifestRows = manifestsBySku.get(String(p.sku ?? "").trim()) ?? [];
      const manifest = manifestRows[0] ?? null;
      const manifestStatus = !manifest
        ? "not_in_manifest"
        : manifest.resolved_product_id === p.id
          ? "product_id_and_sku_match"
          : manifest.resolved_product_id
            ? "product_id_conflict"
            : "sku_only_unresolved";
      const primaryAsset = productAssets.find((asset: any) => String(asset.role ?? "").toLowerCase() === "hero") ?? productAssets[0] ?? null;
      const snapshot = manifest?.shopify_product_id ? snapshotsByProductId.get(String(manifest.shopify_product_id)) ?? null : null;
      const shopify = shopifySnapshotStatus(manifest, p, snapshot, snapshotsBySku.get(String(p.sku ?? "").trim()) ?? []);
      return {
        id: p.id,
        sku: p.sku,
        handle: p.handle,
        title: p.title,
        product_type: p.product_type,
        price: p.variant_price,
        inventory: p.variant_inventory_qty,
        image: primaryAsset?.canonical_url ?? p.image_src,
        images: productAssets.map((asset: any) => ({
          url: asset.canonical_url,
          role: asset.role,
          alt_text: asset.alt_text ?? null,
          position: asset.image_position ?? null,
        })),
        catalog_reconciliation: {
          manifest_status: manifestStatus,
          manifest_reconciliation_status: manifest?.reconciliation_status ?? null,
          manifest_asset_state: manifest?.resolved_asset_state ?? null,
          storefront_eligible: manifest?.storefront_eligible ?? null,
          media_status: productAssets.length ? "web_ready_registry_assets" : p.image_src ? "product_image_fallback" : "no_web_ready_asset",
          web_ready_asset_count: productAssets.length,
          shopify_mapping: shopify,
        },
        score: p.recommendation_score,
        lifecycle: performance[p.id]?.lifecycle ?? null,
        rationale: "Matched to current intent, profile context, availability and observed product performance; canonical media and cross-channel link confidence are reported separately.",
        route: `/product/${p.handle}`,
      };
    });

    const sessionId = input.session_id ? String(input.session_id) : null;
    const rsid = input.rsid ? String(input.rsid) : null;
    if (ranked.length) {
      await db.from("chat_commerce_events").insert(ranked.map((p: any) => ({
        session_id: sessionId ?? `recommendation:${crypto.randomUUID()}`,
        event: "recommendation_served",
        product_sku: p.sku,
        value: p.recommendation_score,
        metadata: { user_id: userId, query: ctx.query, goal: ctx.goal, budget_tier: ctx.budget_tier, rsid, source: "chatb2k-recommend" },
      })));
    }

    return json({
      orchestrator: "ChatB2K",
      version: "1.1",
      source_of_truth: "public.products + public.resofit_catalog_assets; manifest and Shopify snapshot are reconciliation evidence only",
      context: ctx,
      recommendations,
      rules: {
        fixed_offer: false,
        fixed_price: false,
        fixed_sku: false,
        catalog_authoritative: true,
        canonical_media_authoritative: true,
        manifest_conflicts_never_auto_repaired: true,
        stale_or_ambiguous_shopify_mappings_never_used_for_checkout: true,
        unavailable_products_excluded: true,
        revenue_feedback_ready: true,
      },
    });
  } catch (error) {
    console.error("chatb2k-recommend", error);
    return json({ error: "Recommendation failed" }, 500);
  }
});
