-- Additive inbox for authenticated Shopify non-payment webhook deliveries.
-- Payment/order-paid processing remains isolated in the existing orders route.
create table if not exists public.shopify_webhook_events (
  id uuid primary key default gen_random_uuid(),
  shop_domain text not null,
  webhook_id text not null,
  topic text not null check (topic in (
    'orders/create',
    'orders/updated',
    'checkouts/create',
    'inventory_levels/update'
  )),
  payload jsonb not null,
  received_at timestamptz not null default now(),
  unique (shop_domain, webhook_id)
);

create index if not exists shopify_webhook_events_topic_received_idx
  on public.shopify_webhook_events (topic, received_at desc);

alter table public.shopify_webhook_events enable row level security;
revoke all on public.shopify_webhook_events from anon, authenticated;
grant all on public.shopify_webhook_events to service_role;
