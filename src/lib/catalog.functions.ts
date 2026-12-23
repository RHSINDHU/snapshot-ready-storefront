import { createServerFn } from '@tanstack/react-start';
import { products as samples } from '@/data/products';

export const getStoreCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const { listStoreCatalog } = await import('./catalog.server');
  const live = await listStoreCatalog();
  if (!live) return { products: samples, categories: [] };
  return { products: [...live.products, ...samples], categories: live.categories };
});
