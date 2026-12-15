import { Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { formatPrice, type Product } from "@/data/products";
import { useCart } from "@/lib/cart";

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { addItem } = useCart();
  return (
    <article className="group min-w-0">
      <div className="relative overflow-hidden bg-secondary">
        <Link to="/products/$slug" params={{ slug: product.slug }} aria-label={`View ${product.name}`} className="block aspect-[4/5]">
          <img src={product.image} alt={product.name} loading={priority ? "eager" : "lazy"} className="size-full object-cover transition duration-700 ease-out group-hover:scale-[1.035] group-hover:opacity-0" />
          <img src={product.gallery[1] ?? product.image} alt="" loading="lazy" className="absolute inset-0 -z-0 size-full object-cover opacity-0 transition duration-700 group-hover:scale-[1.035] group-hover:opacity-100" />
        </Link>
        {product.badge && <span className="absolute left-3 top-3 bg-background px-3 py-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em]">{product.badge}</span>}
        {product.isNew && !product.badge && <span className="absolute left-3 top-3 bg-background px-3 py-1.5 text-[0.58rem] font-semibold uppercase tracking-[0.16em]">New</span>}
        {!product.inStock && <span className="absolute inset-x-0 bottom-0 bg-background/90 py-3 text-center text-[0.62rem] uppercase tracking-[0.16em]">Out of stock</span>}
        {product.inStock && (
          <button onClick={() => addItem(product)} className="absolute inset-x-3 bottom-3 flex translate-y-3 cursor-pointer items-center justify-center gap-2 bg-background/95 py-3 text-[0.62rem] font-semibold uppercase tracking-[0.14em] opacity-0 transition duration-300 hover:bg-primary hover:text-primary-foreground group-hover:translate-y-0 group-hover:opacity-100 focus:translate-y-0 focus:opacity-100 max-lg:translate-y-0 max-lg:opacity-100">
            <Plus className="size-3.5" /> Quick add
          </button>
        )}
      </div>
      <div className="pt-4 text-center">
        <p className="text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground">{product.category}</p>
        <h3 className="mt-1.5 font-display text-[1.35rem] leading-tight">
          <Link to="/products/$slug" params={{ slug: product.slug }} className="transition-colors hover:text-gold">{product.name}</Link>
        </h3>
        <p className="mt-1.5 text-xs tracking-wide text-muted-foreground">{product.regularPrice !== undefined && product.regularPrice > product.price && <del className="mr-2">{formatPrice(product.regularPrice, product.currency)}</del>}{formatPrice(product.price, product.currency)}</p>
      </div>
    </article>
  );
}
