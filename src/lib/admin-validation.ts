import { z } from 'zod';

const money = z.number().finite().min(0).max(99999999).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.00001, 'Use at most two decimal places.');
export const productInput = z.object({
  id: z.uuid().optional(), name: z.string().trim().min(1).max(200),
  description: z.string().max(10000), sku: z.string().trim().min(1).max(100),
  category_id: z.uuid(), price: money, sale_price: money.nullable(),
  currency: z.enum(['CAD', 'USD']), product_images: z.array(z.string().max(2000)).max(12),
  is_featured: z.boolean(), is_published: z.boolean(),
}).refine(v => v.sale_price === null || v.sale_price <= v.price, { message: 'Sale price must not exceed the regular price.', path: ['sale_price'] });
export const categoryInput = z.object({ id: z.uuid().optional(), name: z.string().trim().min(1).max(100), slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.'), description: z.string().max(5000), is_active: z.boolean() });
const adjustment = z.number().finite().min(-99999999).max(99999999).refine(v => Math.abs(v * 100 - Math.round(v * 100)) < 0.00001, 'Use at most two decimal places.');
const optionalVariantOption = z.string().trim().max(100).transform(value => value || null);
export const variantInput = z.object({
  id: z.uuid().optional(), product_id: z.uuid(), sku: z.string().trim().min(1).max(100),
  size: optionalVariantOption, colour: optionalVariantOption, price_adjustment: adjustment,
});
export const stockInput = z.object({ id: z.uuid(), stock_quantity: z.number().int().min(0).max(2147483647), low_stock_threshold: z.number().int().min(0).max(2147483647), previous_quantity: z.number().int().min(0) });
export function isLowStock(quantity: number, threshold: number) { return quantity <= threshold; }
export function assertAdminRole(allowed: boolean | null) { if (allowed !== true) throw new Error('Administrator access required.'); }