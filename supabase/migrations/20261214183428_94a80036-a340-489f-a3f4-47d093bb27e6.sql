ALTER FUNCTION public.has_role(uuid, public.app_role) SECURITY INVOKER;
CREATE INDEX inventory_variant_product_idx ON public.inventory (variant_id, product_id);