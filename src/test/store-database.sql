-- Live migration regression test. All fixtures roll back inside the subtransaction.
DO $$
DECLARE
  category uuid := gen_random_uuid();
  product uuid := gen_random_uuid();
  draft uuid := gen_random_uuid();
  variant uuid := gen_random_uuid();
  order_record uuid := gen_random_uuid();
  quantity integer;
  adjustment_count integer;
BEGIN
  IF EXISTS(
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND cmd='SELECT'
      AND ('anon'::name=ANY(roles) OR qual NOT ILIKE '%auth.uid()%')
  ) THEN
    RAISE EXCEPTION 'Storage allows a public or unbound photo read';
  END IF;

  BEGIN
    INSERT INTO public.categories(id, name, slug) VALUES(category, 'Database test', 'test-' || category);
    INSERT INTO public.products(id, name, sku, category_id, price, currency, stock_quantity, is_published)
    VALUES(product, 'Test necklace', 'test-' || product, category, 30, 'CAD', 8, true),
          (draft, 'Unpublished test', 'test-' || draft, category, 30, 'USD', 0, false);

    SELECT stock_quantity INTO quantity FROM public.inventory WHERE product_id=product AND variant_id IS NULL;
    IF quantity IS DISTINCT FROM 8 THEN RAISE EXCEPTION 'Initial product stock not synchronized'; END IF;
    UPDATE public.products SET stock_quantity=6 WHERE id=product;
    SELECT stock_quantity INTO quantity FROM public.inventory WHERE product_id=product AND variant_id IS NULL;
    IF quantity IS DISTINCT FROM 6 THEN RAISE EXCEPTION 'Product stock update not synchronized'; END IF;
    UPDATE public.inventory SET stock_quantity=4 WHERE product_id=product AND variant_id IS NULL;
    SELECT stock_quantity INTO quantity FROM public.products WHERE id=product;
    IF quantity IS DISTINCT FROM 4 THEN RAISE EXCEPTION 'Inventory stock update not synchronized'; END IF;
    SELECT count(*) INTO adjustment_count FROM public.inventory_adjustments a JOIN public.inventory i ON i.id=a.inventory_id WHERE i.product_id=product AND i.variant_id IS NULL;
    IF adjustment_count <> 3 THEN RAISE EXCEPTION 'Stock adjustment history should contain initial stock and two changes'; END IF;

    INSERT INTO public.product_variants(id, product_id, sku, size, colour, stock_quantity)
    VALUES(variant, product, 'test-' || variant, 'M', 'Gold', 5);
    UPDATE public.inventory SET stock_quantity=3 WHERE variant_id=variant;
    SELECT stock_quantity INTO quantity FROM public.product_variants WHERE id=variant;
    IF quantity IS DISTINCT FROM 3 THEN RAISE EXCEPTION 'Variant stock update not synchronized'; END IF;
    UPDATE public.product_variants SET stock_quantity=2 WHERE id=variant;
    SELECT stock_quantity INTO quantity FROM public.inventory WHERE variant_id=variant;
    IF quantity IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'Variant inventory update not synchronized'; END IF;

    BEGIN
      UPDATE public.products SET stock_quantity=-1 WHERE id=product;
      RAISE EXCEPTION 'Negative stock was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
      UPDATE public.products SET currency='GBP' WHERE id=product;
      RAISE EXCEPTION 'Unsupported currency was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
      UPDATE public.products SET sale_price=31 WHERE id=product;
      RAISE EXCEPTION 'Sale price above regular price was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
      UPDATE public.inventory SET product_id=draft WHERE variant_id=variant;
      RAISE EXCEPTION 'A variant was attached to the wrong product';
    EXCEPTION WHEN foreign_key_violation THEN NULL; END;

    INSERT INTO public.orders(id, subtotal, discount, shipping_fee, tax_amount, total_amount, currency)
    VALUES(order_record, 60, 5, 4, 3, 62, 'CAD');
    INSERT INTO public.order_items(order_id, product_id, product_name, sku, quantity, unit_price, total_price)
    VALUES(order_record, product, 'Purchased necklace', 'test-purchased', 2, 30, 60);
    UPDATE public.products SET name='Renamed necklace' WHERE id=product;
    IF NOT EXISTS(SELECT 1 FROM public.order_items WHERE order_id=order_record AND product_name='Purchased necklace') THEN
      RAISE EXCEPTION 'Purchased product snapshot changed';
    END IF;
    BEGIN
      UPDATE public.orders SET total_amount=60 WHERE id=order_record;
      RAISE EXCEPTION 'Incorrect order total was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
      UPDATE public.order_items SET total_price=59 WHERE order_id=order_record;
      RAISE EXCEPTION 'Incorrect item total was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;
    BEGIN
      UPDATE public.orders SET status='unknown' WHERE id=order_record;
      RAISE EXCEPTION 'Invalid order status was accepted';
    EXCEPTION WHEN check_violation THEN NULL; END;

    SET LOCAL ROLE anon;
    IF NOT EXISTS(SELECT 1 FROM public.products WHERE id=product) THEN RAISE EXCEPTION 'Published product not accessible to visitors'; END IF;
    IF EXISTS(SELECT 1 FROM public.products WHERE id=draft) THEN RAISE EXCEPTION 'Unpublished product accessible to visitors'; END IF;
    BEGIN
      IF EXISTS(SELECT 1 FROM public.profiles) THEN
        RAISE EXCEPTION 'Visitors can read private profiles';
      END IF;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    RESET ROLE;

    PERFORM set_config('request.jwt.claim.sub', gen_random_uuid()::text, true);
    SET LOCAL ROLE authenticated;
    IF public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'A user without an assigned admin role was accepted as admin'; END IF;
    IF EXISTS(SELECT 1 FROM public.products WHERE id=draft) THEN RAISE EXCEPTION 'Non-admin can view unpublished products'; END IF;
    IF EXISTS(SELECT 1 FROM public.orders WHERE id=order_record) THEN RAISE EXCEPTION 'Customer can view an unrelated order'; END IF;
    BEGIN
      INSERT INTO public.products(name, sku, category_id, price) VALUES('Unauthorized', 'test-unauthorized-' || product, category, 1);
      RAISE EXCEPTION 'Non-admin can create products';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN
      INSERT INTO public.orders(subtotal, total_amount) VALUES(0, 0);
      RAISE EXCEPTION 'Customer can create authoritative orders';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN
      INSERT INTO public.user_roles(user_id, role) VALUES(auth.uid(), 'admin');
      RAISE EXCEPTION 'Customer can grant themselves admin access';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    RESET ROLE;

    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='rollback test fixtures';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: private photo access, inventory synchronization/history, pricing/currency validation, order snapshots/totals/statuses, visitor visibility, unrelated order privacy, and non-admin write/role restrictions';
  END;
END $$;
