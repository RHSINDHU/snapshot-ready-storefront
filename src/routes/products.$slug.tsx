import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check, Minus, Plus, RotateCcw, ShoppingBag, Truck } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import { formatPrice } from "@/data/products";
import { getStoreCatalog } from '@/lib/catalog.functions';
import { useCatalog } from '@/lib/catalog';
import { useCart } from "@/lib/cart";

export const Route = createFileRoute("/products/$slug")({
  loader: async ({ params }) => {
    const catalog = await getStoreCatalog();
    const product = catalog.products.find(p => p.slug === params.slug);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.product.name ?? "Unavailable piece";
    const description = loaderData?.product.description ?? "This ALORII piece is unavailable.";
    return { meta: [{ title: `${name} | ALORII` }, { name: "description", content: description }, { property: "og:title", content: `${name} | ALORII` }, { property: "og:description", content: description }, { property: "og:type", content: "product" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  component: ProductPage,
});

function ProductPage() {
  const { products } = useCatalog();
  const initial = Route.useLoaderData().product;
  const product = products.find(p => p.id === initial.id);
  return product ? <ProductDetail key={product.id} product={product} products={products} /> : <main className="p-16 text-center">This piece is no longer available.</main>;
}

function ProductDetail({ product, products }: { product: import('@/data/products').Product; products: import('@/data/products').Product[] }) {
  const { addItem } = useCart();
  const [selectedImage, setSelectedImage] = useState(product.image);
  const [color, setColor] = useState(product.colors[0]?.name ?? "Default");
  const [size, setSize] = useState(product.sizes?.[1] ?? product.sizes?.[0]);
  const [quantity, setQuantity] = useState(1);
  const related = products.filter((item) => item.category === product.category && item.id !== product.id).slice(0, 4);
  const fallbackRelated = related.length ? related : products.filter((item) => item.id !== product.id).slice(0, 4);

  function add() { addItem(product, quantity, color, size); }

  return (
    <main>
      <div className="mx-auto max-w-[1500px] px-5 pt-5 sm:px-8 lg:px-12"><nav aria-label="Breadcrumb" className="text-[0.58rem] uppercase tracking-[0.14em] text-muted-foreground"><Link to="/" className="hover:text-foreground">Home</Link><span className="mx-2">/</span><Link to="/collections/$handle" params={{ handle: product.category.toLowerCase() }} className="hover:text-foreground">{product.category}</Link><span className="mx-2">/</span><span>{product.name}</span></nav></div>
      <section className="mx-auto grid max-w-[1500px] gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[58%_42%] lg:gap-16 lg:px-12 lg:py-12">
        <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
          <div className="order-2 flex gap-3 sm:order-1 sm:flex-col">{product.gallery.map((image, index) => <button key={image} onClick={() => setSelectedImage(image)} aria-label={`View image ${index + 1} of ${product.name}`} className={`aspect-[4/5] w-16 cursor-pointer overflow-hidden border sm:w-full ${selectedImage === image ? "border-gold" : "border-transparent"}`}><img src={image} alt="" className="size-full object-cover" /></button>)}</div>
          <div className="order-1 aspect-[4/5] overflow-hidden bg-secondary sm:order-2"><img src={selectedImage} alt={product.name} className="size-full object-cover" fetchPriority="high" /></div>
        </div>
        <div className="lg:sticky lg:top-28 lg:self-start lg:py-5">
          <p className="eyebrow text-gold">{product.category}{product.isNew ? " · New arrival" : ""}</p><h1 className="editorial-title mt-4 text-5xl sm:text-6xl">{product.name}</h1><p className="mt-5 text-sm font-medium tracking-wide">{formatPrice(product.price)}</p>
          <p className="mt-6 text-sm leading-7 text-muted-foreground">{product.description}</p>
          <div className="mt-8"><p className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.13em]">Colour: <span className="font-normal text-muted-foreground">{color}</span></p><div className="flex gap-3">{product.colors.map((option) => <button key={option.name} onClick={() => setColor(option.name)} aria-label={`Select ${option.name}`} title={option.name} className={`flex size-8 cursor-pointer items-center justify-center rounded-full border ${color === option.name ? "border-foreground" : "border-transparent"}`}><span className="size-5 rounded-full border border-foreground/10" style={{ backgroundColor: option.hex }} /></button>)}</div></div>
          {product.sizes && <div className="mt-7"><p className="mb-3 text-[0.65rem] font-semibold uppercase tracking-[0.13em]">Size</p><div className="flex gap-2">{product.sizes.map((option) => <button key={option} onClick={() => setSize(option)} className={`size-11 cursor-pointer border text-xs ${size === option ? "bg-primary text-primary-foreground" : "bg-transparent"}`}>{option}</button>)}</div></div>}
          <div className="mt-8 flex gap-3"><div className="flex h-12 items-center border"><button aria-label="Decrease quantity" disabled={quantity === 1} onClick={() => setQuantity((value) => value - 1)} className="flex h-full w-11 cursor-pointer items-center justify-center disabled:opacity-30"><Minus className="size-3.5" /></button><span className="w-8 text-center text-xs">{quantity}</span><button aria-label="Increase quantity" disabled={quantity === 10} onClick={() => setQuantity((value) => value + 1)} className="flex h-full w-11 cursor-pointer items-center justify-center disabled:opacity-30"><Plus className="size-3.5" /></button></div><button disabled={!product.inStock} onClick={add} className="luxury-button h-12 min-h-12 flex-1 px-3"><ShoppingBag className="size-4" />{product.inStock ? "Add to bag" : "Out of stock"}</button></div>
          <button disabled={!product.inStock} onClick={add} className="luxury-button-outline mt-3 h-12 min-h-12 w-full">Buy now</button>
          <div className="mt-7 grid grid-cols-2 gap-4 border-y py-5 text-[0.65rem] leading-5 text-muted-foreground"><p className="flex items-center gap-2"><Truck className="size-4 text-gold" strokeWidth={1.5} /> Free delivery over £75</p><p className="flex items-center gap-2"><RotateCcw className="size-4 text-gold" strokeWidth={1.5} /> Easy 30-day returns</p></div>
          <div className="mt-4 divide-y">
            <details className="group py-4" open><summary className="flex cursor-pointer list-none items-center justify-between text-[0.65rem] font-semibold uppercase tracking-[0.14em]">Product details <Plus className="size-3.5 group-open:hidden" /><Minus className="hidden size-3.5 group-open:block" /></summary><ul className="mt-4 space-y-2 text-xs leading-5 text-muted-foreground">{product.details.map((detail) => <li key={detail} className="flex gap-2"><Check className="mt-0.5 size-3.5 shrink-0 text-gold" />{detail}</li>)}</ul></details>
            <details className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between text-[0.65rem] font-semibold uppercase tracking-[0.14em]">Shipping & returns <Plus className="size-3.5 group-open:hidden" /><Minus className="hidden size-3.5 group-open:block" /></summary><p className="mt-4 text-xs leading-6 text-muted-foreground">Preview delivery is £4.95, or complimentary over £75. This design preview proposes 30-day returns; final policies can be confirmed before launch.</p></details>
            <details className="group py-4"><summary className="flex cursor-pointer list-none items-center justify-between text-[0.65rem] font-semibold uppercase tracking-[0.14em]">Thoughtfully packaged <Plus className="size-3.5 group-open:hidden" /><Minus className="hidden size-3.5 group-open:block" /></summary><p className="mt-4 text-xs leading-6 text-muted-foreground">Every piece is imagined arriving in beautiful, considered packaging, ready to gift or keep just for you.</p></details>
          </div>
        </div>
      </section>
      <section className="mt-10 border-t bg-card py-20"><div className="mx-auto max-w-[1500px] px-5 sm:px-8 lg:px-12"><div className="text-center"><p className="eyebrow text-gold">Complete the feeling</p><h2 className="editorial-title mt-4 text-5xl">You may also love</h2></div><div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">{fallbackRelated.map((item) => <ProductCard key={item.id} product={item} />)}</div></div></section>
    </main>
  );
}
