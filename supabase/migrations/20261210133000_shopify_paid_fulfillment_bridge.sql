create or replace function public.enqueue_shopify_paid_fulfillment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_order jsonb;
  v_shop text;
  v_order_id text;
  v_currency text;
  v_email text;
  v_reference text;
  v_total numeric := 0;
  v_mapped integer := 0;
  v_unmapped integer := 0;
  v_item jsonb;
  v_product_id uuid;
  v_sku text;
  v_qty integer;
  v_price numeric;
  v_fulfillment_id uuid;
  v_status text;
begin
  if new.source_system <> 'shopify' or new.event_name <> 'orders/paid' then return new; end if;
  v_shop := lower(coalesce(new.payload->>'shop_domain', ''));
  if v_shop <> 'w7hm0i-8w.myshopify.com' then return new; end if;
  v_order := new.payload->'shopify';
  if jsonb_typeof(v_order) <> 'object' or lower(coalesce(v_order->>'financial_status', '')) <> 'paid' then return new; end if;
  v_order_id := coalesce(v_order->>'id', new.payload->>'order_id', new.correlation_id);
  if nullif(v_order_id, '') is null then
    raise warning 'Shopify paid event % has no order identifier', new.id;
    return new;
  end if;
  v_currency := upper(coalesce(v_order->>'currency', v_order->>'presentment_currency', 'NGN'));
  v_email := lower(trim(coalesce(v_order->>'email', v_order#>>'{customer,email}', v_order#>>'{billing_address,email}', '')));
  v_reference := 'SHOPIFY-' || v_order_id;
  if jsonb_typeof(v_order->'line_items') <> 'array' then
    raise warning 'Shopify paid event % has no line_items array', new.id;
    return new;
  end if;
  if exists (select 1 from public.resofit_fulfillment_orders where payment_reference = v_reference) then return new; end if;

  for v_item in select value from jsonb_array_elements(v_order->'line_items')
  loop
    v_sku := nullif(trim(coalesce(v_item->>'sku', '')), '');
    v_qty := greatest(1, least(100, coalesce(nullif(v_item->>'quantity','')::integer, 1)));
    v_price := coalesce(nullif(v_item->>'price','')::numeric, 0);
    if v_price < 0 then v_unmapped := v_unmapped + 1; continue; end if;
    select id into v_product_id from public.store_products
      where source_product_sku = v_sku and is_active = true order by updated_at desc limit 1;
    if v_product_id is null or v_sku is null then v_unmapped := v_unmapped + 1; continue; end if;
    v_mapped := v_mapped + 1;
    v_total := v_total + (v_price * v_qty);
  end loop;

  v_status := case when v_unmapped = 0 and v_mapped > 0 then 'pending' else 'exception' end;
  insert into public.resofit_fulfillment_orders
    (payment_reference, customer_email, status, currency, total_amount, metadata, updated_at)
  values
    (v_reference, nullif(v_email, ''), v_status, v_currency, v_total,
     jsonb_build_object('source','shopify','eligibility_event','orders/paid','shopify_order_id',v_order_id,
       'shopify_order_name',coalesce(v_order->>'name',''),'shop_domain',v_shop,
       'shopify_webhook_id',coalesce(new.payload->>'webhook_id',''),
       'mapped_line_item_count',v_mapped,'unmapped_line_item_count',v_unmapped,
       'shipping_address',coalesce(v_order->'shipping_address',v_order->'billing_address','null'::jsonb)),now())
  on conflict (payment_reference) do nothing returning id into v_fulfillment_id;
  if v_fulfillment_id is null then return new; end if;

  for v_item in select value from jsonb_array_elements(v_order->'line_items')
  loop
    v_sku := nullif(trim(coalesce(v_item->>'sku', '')), '');
    v_qty := greatest(1, least(100, coalesce(nullif(v_item->>'quantity','')::integer, 1)));
    select id into v_product_id from public.store_products
      where source_product_sku = v_sku and is_active = true order by updated_at desc limit 1;
    if v_product_id is not null and v_sku is not null then
      insert into public.resofit_fulfillment_items
        (fulfillment_order_id, product_id, sku, quantity, metadata)
      values (v_fulfillment_id,v_product_id,v_sku,v_qty,
        jsonb_build_object('shopify_line_item_id',coalesce(v_item->>'id',''),
          'shopify_variant_id',coalesce(v_item->>'variant_id',''),'title',coalesce(v_item->>'title',''),
          'unit_price',coalesce(v_item->>'price','0'),
          'fulfillment_type',(select fulfillment_type from public.store_products where id=v_product_id)));
    end if;
  end loop;

  insert into public.resofit_fulfillment_events (fulfillment_order_id,from_status,to_status,detail)
  values (v_fulfillment_id,null,v_status,
    jsonb_build_object('source','shopify','event','orders/paid','shopify_order_id',v_order_id,
      'mapped_line_item_count',v_mapped,'unmapped_line_item_count',v_unmapped,
      'queue_state',case when v_status='pending' then 'ready_for_fulfillment_queue' else 'catalog_mapping_required' end));
  return new;
end;
$function$;

revoke all on function public.enqueue_shopify_paid_fulfillment() from public, anon, authenticated;
drop trigger if exists enqueue_shopify_paid_fulfillment_after_event on public.resofit_events;
create trigger enqueue_shopify_paid_fulfillment_after_event
after insert on public.resofit_events
for each row
when (new.source_system = 'shopify' and new.event_name = 'orders/paid')
execute function public.enqueue_shopify_paid_fulfillment();
