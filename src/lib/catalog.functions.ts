import { createServerFn } from '@tanstack/react-start';
import { products as samples } from '@/data/products';

export const getStoreCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const { listStoreCatalog } = await import('./catalog.server');
  const live = await listStoreCatalog();
  if (!live) return { products: samples, categories: [] };
  // Live rows take precedence; bundled samples only fill in pieces the database
  // does not publish yet.
  const liveSlugs = new Set(live.products.map((product) => product.slug));
  return { products: [...live.products, ...samples.filter((sample) => !liveSlugs.has(sample.slug))], categories: live.categories };
});
