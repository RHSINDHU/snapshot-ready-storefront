import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery, useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { Plus, Pencil, Trash2, ImagePlus, Gem, Star } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';
import { adminOptions } from '@/lib/admin-query';
import { saveProduct, deleteProduct } from '@/lib/admin.functions';
import { productInput } from '@/lib/admin-validation';
import { formatPrice } from '@/data/products';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Field, inputClass, Status } from './AdminCommon';
import { VariantManager } from './VariantManager';
type ProductRow = Database['public']['Tables']['products']['Row'];
export function Photo({ value, alt = '' }: { value: string; alt?: string }) {
  const { data } = useQuery({ queryKey: ['admin-photo', value], queryFn: async () => {
    if (!value.startsWith('storage:')) return value;
    const result = await supabase.storage.from('product-images').createSignedUrl(value.slice(8), 3600);
    if (result.error) throw result.error;
    return result.data.signedUrl;
  }, staleTime: 3000000, enabled: Boolean(value) });
  return data ? <img src={data} alt={alt} width={100} height={125} loading="lazy" className="size-full object-cover" /> : <div className="flex size-full items-center justify-center bg-secondary"><Gem className="size-5 text-muted-foreground" /></div>;
}
export function ProductManager() {
  const { data } = useSuspenseQuery(adminOptions()); const queryClient = useQueryClient();
  const [editing, setEditing] = useState<ProductRow | 'new' | null>(null); const [deleting, setDeleting] = useState<ProductRow | null>(null);
  const remove = useServerFn(deleteProduct);
  const mutation = useMutation({ mutationFn: remove, onSuccess: async () => { setDeleting(null); toast.success('Product deleted'); await queryClient.invalidateQueries({ queryKey: ['admin-store'] }); await queryClient.invalidateQueries({ queryKey: ['store-catalog'] }); }, onError: e => toast.error(e.message) });
  return <><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow text-gold">Your collection</p><h1 className="mt-2 font-display text-5xl">Products</h1><p className="mt-3 text-sm text-muted-foreground">{data.totalProducts} products in Supabase · Existing storefront samples are unchanged.</p></div><button onClick={() => setEditing('new')} className="luxury-button rounded-lg"><Plus className="size-4" /> Add product</button></div>{data.totalProducts > 500 && <p className="mt-4 text-sm">Showing your latest 500 products.</p>}<div className="mt-8 overflow-x-auto rounded-xl border bg-background">{data.products.length ? <table className="w-full min-w-[700px] text-left text-sm"><thead className="border-b bg-secondary/40 text-xs text-muted-foreground"><tr><th className="p-5">Product</th><th>Category</th><th>Price</th><th>Status</th><th className="p-5">Actions</th></tr></thead><tbody className="divide-y">{data.products.map(p => <tr key={p.id}><td className="flex items-center gap-4 p-5"><div className="h-16 w-12 shrink-0 overflow-hidden rounded-md"><Photo value={p.product_images[0] ?? ''} /></div><div><p className="font-medium">{p.name}{p.is_featured && <Star className="ml-2 inline size-3 text-gold" />}</p><p className="mt-1 text-xs text-muted-foreground">{p.sku}</p></div></td><td>{data.categories.find(c => c.id === p.category_id)?.name ?? '—'}</td><td>{p.sale_price !== null && <del className="mr-2 text-xs text-muted-foreground">{formatPrice(p.price, p.currency)}</del>}{formatPrice(p.sale_price ?? p.price, p.currency)}</td><td><Status>{p.is_published ? 'Published' : 'Draft'}</Status></td><td className="p-5"><button aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)} className="p-2"><Pencil className="size-4" /></button><button aria-label={`Delete ${p.name}`} onClick={() => setDeleting(p)} className="p-2 text-destructive"><Trash2 className="size-4" /></button></td></tr>)}</tbody></table> : <div className="px-6 py-20 text-center"><Gem className="mx-auto size-10 text-gold" /><h2 className="mt-5 font-display text-3xl">Your next beautiful piece starts here</h2><p className="mt-3 text-sm text-muted-foreground">Create a category, then add products, photographs and pricing.</p><Link to="/admin/categories" className="luxury-button-outline mt-6 rounded-lg">Manage categories</Link></div>}</div>{editing && <ProductEditor key={typeof editing === 'string' ? 'new' : editing.id} product={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
  <Dialog open={!!deleting} onOpenChange={open => !open && !mutation.isPending && setDeleting(null)}><DialogContent><DialogTitle>Delete product?</DialogTitle><DialogDescription>This permanently removes “{deleting?.name}” from your catalogue and its stock records. Existing order snapshots are retained. Uploaded files are not automatically erased.</DialogDescription><div className="mt-4 flex gap-3"><button className="luxury-button-outline rounded-lg" disabled={mutation.isPending} onClick={() => setDeleting(null)}>Cancel</button><button className="luxury-button rounded-lg" disabled={mutation.isPending} onClick={() => deleting && mutation.mutate({ data: { id: deleting.id } })}>{mutation.isPending ? 'Deleting…' : 'Confirm deletion'}</button></div></DialogContent></Dialog></>;
}
function ProductEditor({ product, onClose }: { product: ProductRow | null; onClose: () => void }) {
  const { data } = useSuspenseQuery(adminOptions()); const queryClient = useQueryClient(); const save = useServerFn(saveProduct);
  const [images, setImages] = useState(product?.product_images ?? []); const [removed, setRemoved] = useState<string[]>([]); const [uploading, setUploading] = useState(false); const [error, setError] = useState('');
  const mutation = useMutation({ mutationFn: save, onSuccess: async () => {
    const paths = removed.filter(v => v.startsWith('storage:') && !images.includes(v)).map(v => v.slice(8));
    if (paths.length) { const result = await supabase.storage.from('product-images').remove(paths); if (result.error) toast.warning('Product saved, but some detached images could not be erased.'); }
    await queryClient.invalidateQueries({ queryKey: ['admin-store'] }); await queryClient.invalidateQueries({ queryKey: ['store-catalog'] }); toast.success('Product saved'); onClose();
  }, onError: e => setError(e.message) });
  async function upload(files: FileList | null) {
    if (!files) return; setError(''); setUploading(true);
    try {
      if (images.length + files.length > 12) throw new Error('Use at most 12 photos per product.');
      const added: string[] = [];
      for (const file of Array.from(files)) {
        if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error('Choose JPEG, PNG or WebP photos up to 10 MB each.');
        const ext = file.type === 'image/jpeg' ? 'jpg' : file.type === 'image/png' ? 'png' : 'webp';
        const path = `${data.userId}/${crypto.randomUUID()}.${ext}`;
        const result = await supabase.storage.from('product-images').upload(path, file, { contentType: file.type, upsert: false });
        if (result.error) throw new Error('Photo upload failed. Check your connection and administrator access.');
        added.push(`storage:${path}`); setImages(previous => [...previous, `storage:${path}`]);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Photo upload failed.'); } finally { setUploading(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); const f = new FormData(event.currentTarget);
    const values = { ...(product ? { id: product.id } : {}), name: String(f.get('name')), sku: String(f.get('sku')), description: String(f.get('description')), category_id: String(f.get('category')), price: Number(f.get('price')), sale_price: f.get('sale') ? Number(f.get('sale')) : null, currency: String(f.get('currency')), product_images: images, is_featured: f.get('featured') === 'on', is_published: f.get('published') === 'on' };
    const parsed = productInput.safeParse(values); if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check your product details.'); return; }
    if (values.is_published && !images.length) { setError('Upload at least one photo before publishing.'); return; }
    mutation.mutate({ data: parsed.data });
  }
  const busy = uploading || mutation.isPending;
  return <Dialog open onOpenChange={open => !open && !busy && onClose()}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto rounded-xl"><DialogTitle className="font-display text-3xl">{product ? 'Edit product' : 'Add product'}</DialogTitle><DialogDescription>Save a draft or publish your piece to the storefront. Stock is managed in Inventory.</DialogDescription><form onSubmit={submit} className="mt-3 space-y-5"><div className="grid gap-5 sm:grid-cols-2"><Field label="Product name"><input className={inputClass} name="name" required defaultValue={product?.name} /></Field><Field label="SKU"><input className={inputClass} name="sku" required defaultValue={product?.sku} /></Field></div><Field label="Description"><textarea className={inputClass} rows={4} name="description" defaultValue={product?.description ?? ''} /></Field><div className="grid gap-5 sm:grid-cols-2"><Field label="Category"><select className={inputClass} name="category" required defaultValue={product?.category_id ?? ''}><option value="" disabled>Select a category</option>{data.categories.map(c => <option key={c.id} value={c.id}>{c.name}{!c.is_active ? ' (inactive)' : ''}</option>)}</select></Field><Field label="Currency"><select className={inputClass} name="currency" defaultValue={product?.currency ?? 'CAD'}><option value="CAD">CAD — Canadian dollar</option><option value="USD">USD — US dollar</option></select></Field><Field label="Regular price"><input className={inputClass} name="price" type="number" step="0.01" min="0" required defaultValue={product?.price ?? ''} /></Field><Field label="Sale price (optional)"><input className={inputClass} name="sale" type="number" step="0.01" min="0" defaultValue={product?.sale_price ?? ''} /></Field></div><section><p className="text-sm font-medium">Product photos</p><p className="mt-1 text-xs leading-6 text-muted-foreground">First photo is the main image. To replace a photo, upload the new one and remove the old one. Removed photos are erased only after saving. Unsaved uploads stay private.</p><div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4">{images.map((v, index) => <div key={v} className="overflow-hidden rounded-lg border"><div className="aspect-[4/5]"><Photo value={v} /></div><div className="space-y-2 p-2"><button type="button" className="w-full text-xs" onClick={() => setImages([v, ...images.filter(x => x !== v)])}>{index === 0 ? 'Main image' : 'Make main'}</button><button type="button" className="w-full text-xs text-destructive" onClick={() => { setRemoved(r => [...r, v]); setImages(r => r.filter(x => x !== v)); }}>Remove photo {index + 1}</button></div></div>)}</div><label className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-3 text-sm"><ImagePlus className="size-4" />{uploading ? 'Uploading photos…' : 'Upload photos'}<input type="file" aria-label="Upload product photos" className="sr-only" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { void upload(e.target.files); e.target.value = ''; }} /></label></section>{product ? <VariantManager productId={product.id} currency={product.currency} /> : <p className="border-t pt-5 text-xs text-muted-foreground">Save this product before adding size or colour variants.</p>}<div className="flex flex-wrap gap-6 text-sm"><label className="flex gap-2"><input type="checkbox" name="featured" defaultChecked={product?.is_featured} />Featured product</label><label className="flex gap-2"><input type="checkbox" name="published" defaultChecked={product?.is_published} />Published</label></div>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="flex justify-end gap-3 border-t pt-5"><button type="button" disabled={busy} onClick={onClose} className="luxury-button-outline rounded-lg">Cancel</button><button disabled={busy || !data.categories.length} className="luxury-button rounded-lg">{mutation.isPending ? 'Saving…' : 'Save product'}</button></div>{!data.categories.length && <p className="text-xs">Create a category first to save a product.</p>}</form></DialogContent></Dialog>;
}
