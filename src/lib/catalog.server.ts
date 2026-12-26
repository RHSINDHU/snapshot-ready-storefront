import type { RowDataPacket } from 'mysql2';
import type { Product } from '@/data/products';

export type StoreCategory = { id: string; name: string; slug: string; description: string | null };

type CategoryRow = RowDataPacket & StoreCategory;

type ProductRow = RowDataPacket & {
  id: string;
  name: string;
  description: string | null;
  category_id: string;
  price: string | number;
  currency: string;
  sale_price: string | number | null;
  product_images: unknown;
  material: string | null;
  available_sizes: unknown;
  available_colours: unknown;
  stock_quantity: number;
  is_featured: number;
  created_at: Date | string;
};

function toList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((entry): entry is string => typeof entry === 'string');
  if (typeof value === 'string' && value.length > 0) {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
    } catch {
      return [];
    }
  }
  return [];
}

// Reads the published catalogue from the AWS RDS MySQL store database. Returns
// null when the database is not configured or unreachable so the storefront can
// fall back to its bundled sample catalogue.
export async function listStoreCatalog(): Promise<{ products: Product[]; categories: StoreCategory[] } | null> {
  try {
    const { storePool } = await import('./db.server');
    const pool = storePool();
    const [categories] = await pool.query<CategoryRow[]>(
      'SELECT id, name, slug, description FROM store_categories WHERE is_active = 1 ORDER BY name',
    );
    const [items] = await pool.query<ProductRow[]>(
      'SELECT id, name, description, category_id, price, currency, sale_price, product_images, material, available_sizes, available_colours, stock_quantity, is_featured, created_at FROM store_products WHERE is_published = 1 ORDER BY created_at DESC LIMIT 1000',
    );
    const products: Product[] = [];
    for (const item of items) {
      const category = categories.find(entry => entry.id === item.category_id);
      if (!category) continue;
      const gallery = toList(item.product_images).filter(Boolean);
      const sizes = toList(item.available_sizes);
      products.push({
        id: item.id,
        slug: item.id,
        name: item.name,
        category: category.name,
        categorySlug: category.slug,
        price: Number(item.sale_price ?? item.price),
        regularPrice: Number(item.price),
        currency: item.currency,
        image: gallery[0] ?? '',
        gallery,
        description: item.description ?? '',
        details: item.material ? [item.material] : [],
        colors: toList(item.available_colours).map(name => ({ name, hex: '#C6A76A' })),
        ...(sizes.length ? { sizes } : {}),
        bestseller: Boolean(item.is_featured),
        isNew: Date.now() - new Date(item.created_at).getTime() < 30 * 86400000,
        inStock: item.stock_quantity > 0,
      });
    }
    return { products, categories };
  } catch (error) {
    console.error('Store catalogue unavailable:', error instanceof Error ? error.message : error);
    return null;
  }
}
