import type { Product } from '@/data/products';

export type StoreCategory = { id: string; name: string; slug: string; description: string | null };

type ApiImage = { original?: string | null; thumbnail?: string | null } | string | null;

type ApiProduct = {
  id: number | string;
  name?: string | null;
  slug?: string | null;
  description?: string | null;
  price?: number | string | null;
  sale_price?: number | string | null;
  image?: ApiImage;
  gallery?: ApiImage[] | null;
  categories?: { id?: number | string; name?: string; slug?: string }[] | null;
  type?: { name?: string; slug?: string } | null;
  details?: unknown;
  colors?: { name?: string; hex?: string }[] | null;
  sizes?: unknown;
  badge?: string | null;
  isNew?: boolean;
  is_new?: boolean;
  bestseller?: boolean;
  in_stock?: boolean;
  is_featured?: number | boolean;
  quantity?: number | null;
  status?: string | null;
};

function apiBase(): string {
  return (process.env['STORE_API_URL'] ?? 'http://localhost:9000/api').replace(/\/+$/, '');
}

function shopSlug(): string {
  return process.env['STORE_SHOP_SLUG'] ?? 'alorii-jewellery';
}

// The admin panel serves uploaded photos through the API and ships bundled
// sample photography as `/images/*`. Resolve both to an absolute URL the
// storefront can render.
function imageUrl(value: ApiImage | undefined): string {
  if (!value) return '';
  const raw = typeof value === 'string' ? value : value.original ?? value.thumbnail ?? '';
  if (!raw) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/images/')) return raw;
  return `${apiBase()}${raw.startsWith('/') ? '' : '/'}${raw}`;
}

function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0) : [];
}

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Store API ${url} responded ${response.status}`);
  return (await response.json()) as T;
}

// Reads the live catalogue from the admin REST API, scoped to the single ALORII
// shop. Returns null when the API is unreachable so the storefront falls back
// to its bundled sample catalogue.
export async function listStoreCatalog(): Promise<{ products: Product[]; categories: StoreCategory[] } | null> {
  const base = apiBase();
  try {
    const shops = await json<any[] | { data?: any[] }>(`${base}/shops?limit=100`);
    const shopList = Array.isArray(shops) ? shops : shops?.data ?? [];
    const shop = shopList.find((entry) => entry?.slug === shopSlug()) ?? shopList[0];
    if (!shop) throw new Error('No shop is published in the admin panel.');

    const params = new URLSearchParams({ limit: '100', search: `shop_id:${shop.id}` });
    const payload = await json<any[] | { data?: ApiProduct[] }>(`${base}/products?${params.toString()}`);
    const rows = Array.isArray(payload) ? payload : payload?.data ?? [];

    const products: Product[] = [];
    const categories = new Map<string, StoreCategory>();
    for (const row of rows) {
      if (row.status && row.status !== 'publish') continue;
      const primary = row.categories?.[0];
      const category = primary?.name ?? row.type?.name ?? 'Jewellery';
      const categorySlug = primary?.slug ?? row.type?.slug ?? 'jewellery';
      const gallery = (Array.isArray(row.gallery) ? row.gallery : []).map(imageUrl).filter(Boolean);
      const image = imageUrl(row.image) || gallery[0] || '';
      const colors = (Array.isArray(row.colors) ? row.colors : [])
        .filter((colour): colour is { name: string; hex?: string } => Boolean(colour?.name))
        .map((colour) => ({ name: colour.name, hex: colour.hex ?? '#C6A76A' }));
      const sizes = toStringList(row.sizes);
      products.push({
        id: row.id,
        slug: row.slug ?? String(row.id),
        name: row.name ?? 'Untitled piece',
        category,
        categorySlug,
        price: Number(row.sale_price ?? row.price ?? 0),
        regularPrice: Number(row.price ?? row.sale_price ?? 0),
        image,
        gallery: gallery.length ? gallery : image ? [image] : [],
        description: row.description ?? '',
        details: toStringList(row.details),
        colors: colors.length ? colors : [{ name: 'Gold', hex: '#C6A76A' }],
        ...(sizes.length ? { sizes } : {}),
        ...(row.badge ? { badge: row.badge } : {}),
        isNew: Boolean(row.isNew ?? row.is_new),
        bestseller: Boolean(row.bestseller ?? row.is_featured),
        inStock: row.in_stock ?? Number(row.quantity ?? 0) > 0,
      });
      if (!categories.has(categorySlug)) {
        categories.set(categorySlug, { id: String(primary?.id ?? categorySlug), name: category, slug: categorySlug, description: null });
      }
    }

    if (!products.length) return null;
    return { products, categories: [...categories.values()] };
  } catch (error) {
    console.error('Store catalogue unavailable:', error instanceof Error ? error.message : error);
    return null;
  }
}
