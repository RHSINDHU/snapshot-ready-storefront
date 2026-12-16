import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { productInput, categoryInput, variantInput, stockInput } from './admin-validation';

export const getAdminData = createServerFn({ method: 'GET' }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  setResponseHeader('Cache-Control', 'private, no-store');
  const [products, categories, inventory, history, variants] = await Promise.all([
    context.supabase.from('products').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(500),
    context.supabase.from('categories').select('*').order('name').limit(500),
    context.supabase.from('inventory').select('*').order('updated_at', { ascending: false }).limit(500),
    context.supabase.from('inventory_adjustments').select('*').order('created_at', { ascending: false }).limit(100),
    context.supabase.from('product_variants').select('*').order('created_at', { ascending: false }).limit(500),
  ]);
  return { products: requireResult(products.data, products.error), categories: requireResult(categories.data, categories.error), inventory: requireResult(inventory.data, inventory.error), history: requireResult(history.data, history.error), variants: requireResult(variants.data, variants.error), totalProducts: products.count ?? 0, userId: context.userId };
});

export const saveProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => productInput.parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const result = id ? await context.supabase.from('products').update(values).eq('id', id).select().single() : await context.supabase.from('products').insert(values).select().single();
  return requireResult(result.data, result.error);
});
export const deleteProduct = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const result = await context.supabase.from('products').delete().eq('id', data.id).select('id').single();
  return requireResult(result.data, result.error);
});
export const saveCategory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => categoryInput.parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const result = id ? await context.supabase.from('categories').update(values).eq('id', id).select().single() : await context.supabase.from('categories').insert(values).select().single();
  return requireResult(result.data, result.error);
});
export const deleteCategory = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.uuid() }).parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const used = await context.supabase.from('products').select('id').eq('category_id', data.id).limit(1);
  if (used.error || used.data?.length) throw new Error('Move products to another category before deleting this category.');
  const result = await context.supabase.from('categories').delete().eq('id', data.id).select('id').single();
  return requireResult(result.data, result.error);
});
export const saveVariant = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => variantInput.parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const { id, ...values } = data;
  const result = id
    ? await context.supabase.from('product_variants').update(values).eq('id', id).eq('product_id', data.product_id).select().single()
    : await context.supabase.from('product_variants').insert(values).select().single();
  return requireResult(result.data, result.error);
});
export const deleteVariant = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => z.object({ id: z.uuid(), product_id: z.uuid() }).parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const result = await context.supabase.from('product_variants').delete().eq('id', data.id).eq('product_id', data.product_id).select('id').single();
  return requireResult(result.data, result.error);
});
export const saveStock = createServerFn({ method: 'POST' }).middleware([requireSupabaseAuth]).inputValidator(d => stockInput.parse(d)).handler(async ({ data, context }) => {
  const { verifyAdmin, requireResult } = await import('./admin.server');
  await verifyAdmin(context.supabase, context.userId);
  const result = await context.supabase.from('inventory').update({ stock_quantity: data.stock_quantity, low_stock_threshold: data.low_stock_threshold }).eq('id', data.id).eq('stock_quantity', data.previous_quantity).select().maybeSingle();
  if (!result.data && !result.error) throw new Error('Stock changed since you opened this form. Refresh before trying again.');
  return requireResult(result.data, result.error);
});