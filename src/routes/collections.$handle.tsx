import { useMemo, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import { getCollection, getCollectionProducts } from "@/data/products";
import { getStoreCatalog } from '@/lib/catalog.functions';
import { useCatalog } from '@/lib/catalog';

export const Route = createFileRoute("/collections/$handle")({
  loader: async ({ params }) => {
    const catalog = await getStoreCatalog();
    const custom = catalog.categories.find(c => c.slug === params.handle);
    const collection = getCollection(params.handle) ?? (custom ? { title: custom.name, eyebrow: 'The ALORII edit', description: custom.description ?? '' } : undefined);
    if (!collection) throw notFound();
    return { collection };
  },
  head: ({ loaderData }) => {
    const title = loaderData?.collection.title ?? "Collection";
    const description = loaderData?.collection.description ?? "Explore the ALORII collection.";
    return { meta: [{ title: `${title} | ALORII` }, { name: "description", content: description }, { property: "og:title", content: `${title} | ALORII` }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  component: CollectionPage,
});

function CollectionPage() {
  const { products } = useCatalog();
  const { collection } = Route.useLoaderData();
  const { handle } = Route.useParams();
  const [price, setPrice] = useState("all");
  const [availability, setAvailability] = useState("all");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const baseProducts = products.filter(p => handle === 'all' || (handle === 'new-arrivals' ? p.isNew : handle === 'best-sellers' ? p.bestseller : (p.categorySlug ?? p.category.toLowerCase()) === handle));
  const showCategories = ["all", "new-arrivals", "best-sellers"].includes(handle);

  const visibleProducts = useMemo(() => {
    const filtered = baseProducts.filter((product) => {
      const priceMatch = price === "all" || (price === "under-30" && product.price < 30) || (price === "30-50" && product.price >= 30 && product.price <= 50) || (price === "over-50" && product.price > 50);
      const stockMatch = availability === "all" || (availability === "in-stock" && product.inStock) || (availability === "out-of-stock" && !product.inStock);
      const categoryMatch = category === "all" || product.category === category;
      return priceMatch && stockMatch && categoryMatch;
    });
    return [...filtered].sort((a, b) => sort === "price-low" ? a.price - b.price : sort === "price-high" ? b.price - a.price : sort === "name" ? a.name.localeCompare(b.name) : 0);
  }, [availability, baseProducts, category, price, sort]);

  function resetFilters() { setPrice("all"); setAvailability("all"); setCategory("all"); setSort("featured"); }

  return (
    <main>
      <section className="border-b bg-secondary px-6 py-16 text-center sm:py-20">
        <nav aria-label="Breadcrumb" className="mb-6 text-[0.58rem] uppercase tracking-[0.16em] text-muted-foreground"><Link to="/" className="hover:text-foreground">Home</Link><span className="mx-2">/</span><span>{collection.title}</span></nav>
        <p className="eyebrow text-gold">{collection.eyebrow}</p><h1 className="editorial-title mt-4 text-6xl sm:text-7xl">{collection.title}</h1><p className="mx-auto mt-5 max-w-lg text-sm leading-6 text-muted-foreground">{collection.description}</p>
      </section>
      <section className="mx-auto max-w-[1500px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
        <div className="border-b pb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.15em]"><SlidersHorizontal className="size-4" strokeWidth={1.5} /> Refine</div>
            <p className="text-[0.62rem] uppercase tracking-[0.12em] text-muted-foreground">{visibleProducts.length} piece{visibleProducts.length === 1 ? "" : "s"}</p>
          </div>
          <div className={`mt-5 grid gap-3 sm:grid-cols-2 ${showCategories ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            <FilterSelect label="Price" value={price} onChange={setPrice} options={[["all", "All prices"], ["under-30", "Under £30"], ["30-50", "£30–£50"], ["over-50", "Over £50"]]} />
            {showCategories && <FilterSelect label="Category" value={category} onChange={setCategory} options={[["all", "All categories"], ["Jewellery", "Jewellery"], ["Bags", "Bags"], ["Sunglasses", "Sunglasses"], ["Accessories", "Accessories"], ["Lifestyle", "Lifestyle"]]} />}
            <FilterSelect label="Availability" value={availability} onChange={setAvailability} options={[["all", "All availability"], ["in-stock", "In stock"], ["out-of-stock", "Out of stock"]]} />
            <FilterSelect label="Sort by" value={sort} onChange={setSort} options={[["featured", "Featured"], ["price-low", "Price: low to high"], ["price-high", "Price: high to low"], ["name", "Name: A–Z"]]} />
          </div>
        </div>
        {visibleProducts.length ? <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">{visibleProducts.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 4} />)}</div> : <div className="py-24 text-center"><h2 className="font-display text-4xl">No pieces match just yet</h2><p className="mt-3 text-sm text-muted-foreground">Try a different combination of filters.</p><button onClick={resetFilters} className="luxury-button-outline mt-7">Clear filters</button></div>}
      </section>
    </main>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[][] }) {
  return <label className="relative block"><span className="sr-only">{label}</span><select value={value} onChange={(event) => onChange(event.target.value)} className="h-12 w-full cursor-pointer appearance-none border bg-background px-4 pr-10 text-[0.65rem] font-medium uppercase tracking-[0.1em] outline-none focus:border-gold">{options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}</select><ChevronDown className="pointer-events-none absolute right-4 top-4 size-4 text-muted-foreground" strokeWidth={1.5} /></label>;
}
