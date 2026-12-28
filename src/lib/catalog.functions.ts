import { createServerFn } from '@tanstack/react-start';
import { products as samples } from '@/data/products';

export const getStoreCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const { listStoreCatalog } = await import('./catalog.server');
  const live = await listStoreCatalog();
  // The admin panel is the source of truth for the ALORII shop. The bundled
  // sample catalogue is only used when the admin API is unreachable.
  if (!live) return { products: samples, categories: [] };
  return { products: live.products, categories: live.categories };
});
