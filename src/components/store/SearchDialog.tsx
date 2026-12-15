import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/data/products";
import { useCatalog } from '@/lib/catalog';

export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { products } = useCatalog();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return products.slice(0, 4);
    return products.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(term));
  }, [query, products]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[12%] max-w-2xl translate-y-0 rounded-none border-border bg-background p-0 sm:top-[15%] sm:rounded-none">
        <DialogHeader className="sr-only">
          <DialogTitle>Search ALORII</DialogTitle>
          <DialogDescription>Search products by name or category.</DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-3 border-b px-5 py-4 pr-12">
          <Search className="size-5 text-muted-foreground" strokeWidth={1.5} />
          <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="What are you looking for?" aria-label="Search products" className="h-10 w-full bg-transparent font-display text-2xl outline-none placeholder:text-muted-foreground/60" />
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-5 sm:p-7">
          <p className="eyebrow mb-5 text-muted-foreground">{query ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Popular pieces"}</p>
          {results.length ? (
            <div className="grid gap-3">
              {results.map((product) => (
                <Link key={product.id} to="/products/$slug" params={{ slug: product.slug }} onClick={() => onOpenChange(false)} className="group flex items-center gap-4 border-b pb-3 last:border-0">
                  <img src={product.image} alt="" className="aspect-[4/5] w-16 object-cover" />
                  <div className="flex-1">
                    <p className="font-display text-xl group-hover:text-gold">{product.name}</p>
                    <p className="mt-1 text-[0.6rem] uppercase tracking-[0.14em] text-muted-foreground">{product.category}</p>
                  </div>
                  <p className="text-xs">{formatPrice(product.price, product.currency)}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-10 text-center">
              <p className="font-display text-3xl">No pieces found</p>
              <p className="mt-2 text-sm text-muted-foreground">Try “gold”, “bag” or “lifestyle”.</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
