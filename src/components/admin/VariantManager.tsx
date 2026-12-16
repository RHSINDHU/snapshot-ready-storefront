import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { adminOptions } from '@/lib/admin-query';
import { deleteVariant, saveVariant } from '@/lib/admin.functions';
import { variantInput } from '@/lib/admin-validation';
import { formatPrice } from '@/data/products';
import type { Database } from '@/integrations/supabase/types';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Field, inputClass } from './AdminCommon';

type Variant = Database['public']['Tables']['product_variants']['Row'];

export function VariantManager({ productId, currency }: { productId: string; currency: string }) {
  const { data } = useSuspenseQuery(adminOptions());
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Variant | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Variant | null>(null);
  const [error, setError] = useState('');
  const save = useServerFn(saveVariant);
  const remove = useServerFn(deleteVariant);
  const variants = data.variants.filter(variant => variant.product_id === productId);

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ['admin-store'] });
    await queryClient.invalidateQueries({ queryKey: ['store-catalog'] });
  }
  const saving = useMutation({
    mutationFn: save,
    onSuccess: async () => { await refresh(); setEditing(null); toast.success('Variant saved'); },
    onError: cause => setError(cause.message),
  });
  const removing = useMutation({
    mutationFn: remove,
    onSuccess: async () => { await refresh(); setDeleting(null); toast.success('Variant deleted'); },
    onError: cause => setError(cause.message),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const parsed = variantInput.safeParse({
      ...(editing && editing !== 'new' ? { id: editing.id } : {}),
      product_id: productId,
      sku: form.get('sku'),
      size: form.get('size'),
      colour: form.get('colour'),
      price_adjustment: Number(form.get('adjustment')),
    });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? 'Check the variant details.'); return; }
    setError('');
    saving.mutate({ data: parsed.data });
  }

  const current = editing && editing !== 'new' ? editing : null;
  return <section className="border-t pt-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-sm font-medium">Product variants</h3><p className="mt-1 text-xs leading-6 text-muted-foreground">Add sizes or colours with their own SKU and price adjustment. New variants start at zero stock; adjust quantities in Inventory.</p></div>
      <button type="button" className="luxury-button-outline rounded-lg" onClick={() => { setError(''); setEditing('new'); }}><Plus className="size-4" /> Add variant</button>
    </div>
    {variants.length ? <div className="mt-4 divide-y rounded-lg border">{variants.map(variant => <div key={variant.id} className="flex flex-wrap items-center gap-3 p-3 text-sm">
      <div className="min-w-0 flex-1"><p className="font-medium">{[variant.size, variant.colour].filter(Boolean).join(' · ') || 'Default variant'}</p><p className="mt-1 text-xs text-muted-foreground">{variant.sku} · {variant.stock_quantity} in stock</p></div>
      <span className="text-xs">{variant.price_adjustment === 0 ? 'No price adjustment' : `${variant.price_adjustment > 0 ? '+' : ''}${formatPrice(variant.price_adjustment, currency)}`}</span>
      <button type="button" aria-label={`Edit variant ${variant.sku}`} className="p-2" onClick={() => { setError(''); setEditing(variant); }}><Pencil className="size-4" /></button>
      <button type="button" aria-label={`Delete variant ${variant.sku}`} className="p-2 text-destructive" onClick={() => { setError(''); setDeleting(variant); }}><Trash2 className="size-4" /></button>
    </div>)}</div> : <p className="mt-4 rounded-lg border border-dashed p-4 text-xs text-muted-foreground">No variants yet. The product’s main stock remains available in Inventory.</p>}
    <Dialog open={!!editing} onOpenChange={open => !open && !saving.isPending && setEditing(null)}>
      <DialogContent key={current?.id ?? 'new'}><DialogTitle>{current ? 'Edit variant' : 'Add variant'}</DialogTitle><DialogDescription>SKU must be unique. Leave size or colour blank when it does not apply.</DialogDescription>
        <form onSubmit={submit} className="space-y-5"><Field label="Variant SKU"><input className={inputClass} name="sku" required defaultValue={current?.sku} /></Field><div className="grid gap-5 sm:grid-cols-2"><Field label="Size (optional)"><input className={inputClass} name="size" defaultValue={current?.size ?? ''} /></Field><Field label="Colour (optional)"><input className={inputClass} name="colour" defaultValue={current?.colour ?? ''} /></Field></div><Field label={`Price adjustment (${currency})`}><input className={inputClass} name="adjustment" type="number" step="0.01" required defaultValue={current?.price_adjustment ?? 0} /></Field>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<button className="luxury-button w-full rounded-lg" disabled={saving.isPending}>{saving.isPending ? 'Saving…' : 'Save variant'}</button></form>
      </DialogContent>
    </Dialog>
    <Dialog open={!!deleting} onOpenChange={open => !open && !removing.isPending && setDeleting(null)}>
      <DialogContent><DialogTitle>Delete variant?</DialogTitle><DialogDescription>Delete “{deleting?.sku}” and its current stock record? Existing order-item snapshots are retained.</DialogDescription>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<div className="mt-4 flex gap-3"><button className="luxury-button-outline rounded-lg" disabled={removing.isPending} onClick={() => setDeleting(null)}>Cancel</button><button className="luxury-button rounded-lg" disabled={removing.isPending} onClick={() => deleting && removing.mutate({ data: { id: deleting.id, product_id: productId } })}>{removing.isPending ? 'Deleting…' : 'Confirm deletion'}</button></div></DialogContent>
    </Dialog>
  </section>;
}
