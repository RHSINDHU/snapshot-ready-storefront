REVOKE ALL ON TABLE public.categories, public.products, public.product_variants, public.inventory, public.inventory_adjustments, public.profiles, public.customer_addresses, public.orders, public.order_items, public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.categories, public.products, public.product_variants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories, public.products, public.product_variants, public.inventory, public.customer_addresses, public.orders, public.order_items, public.user_roles TO authenticated;
GRANT SELECT ON public.inventory_adjustments, public.profiles TO authenticated;
GRANT UPDATE (full_name, phone, updated_at) ON public.profiles TO authenticated;
GRANT ALL ON public.categories, public.products, public.product_variants, public.inventory, public.inventory_adjustments, public.profiles, public.customer_addresses, public.orders, public.order_items, public.user_roles TO service_role;