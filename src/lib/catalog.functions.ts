import { createServerFn } from '@tanstack/react-start';
import { products as samples, type Product } from '@/data/products';

export const getStoreCatalog = createServerFn({ method: 'GET' }).handler(async () => {
  const { publicStoreClient } = await import('./catalog.server');
  const client = publicStoreClient();
  const [items, categories] = await Promise.all([
    client.from('products').select('id,name,description,sku,category_id,price,currency,sale_price,product_images,material,available_sizes,available_colours,stock_quantity,is_featured,created_at').eq('is_published', true).order('created_at', { ascending: false }).limit(1000),
    client.from('categories').select('id,name,slug,description').eq('is_active', true).limit(500),
  ]);
  if (items.error || categories.error) throw new Error('The store catalogue could not load. Please try again.');
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const live: Product[] = [];
  for (const item of items.data ?? []) {
    const category = categories.data?.find(c => c.id === item.category_id);
    if (!category) continue;
    const gallery = await Promise.all(item.product_images.map(async image => {
      if (!image.startsWith('storage:')) return image;
      const result = await supabaseAdmin.storage.from('product-images').createSignedUrl(image.slice(8), 3600);
      return result.data?.signedUrl ?? '';
    }));
    live.push({ id: item.id, slug: item.id, name: item.name, category: category.name, categorySlug: category.slug,
      price: item.sale_price ?? item.price, regularPrice: item.price, currency: item.currency,
      image: gallery[0] ?? '', gallery: gallery.filter(Boolean), description: item.description ?? '',
      details: item.material ? [item.material] : [], colors: item.available_colours.map(name => ({ name, hex: '#C6A76A' })),
      ...(item.available_sizes.length ? { sizes: item.available_sizes } : {}),
      bestseller: item.is_featured, isNew: Date.now() - Date.parse(item.created_at) < 30 * 86400000, inStock: item.stock_quantity > 0,
    });
  }
  return { products: [...live, ...samples], categories: categories.data ?? [] };
});