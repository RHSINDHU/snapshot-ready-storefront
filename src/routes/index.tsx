import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Package, RotateCcw, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/store/ProductCard";
import { products } from "@/data/products";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ALORII | Everyday Elegance, Beautifully Curated" },
      { name: "description", content: "Discover timeless jewellery, bags and accessories designed to elevate your everyday style." },
      { property: "og:title", content: "ALORII | Everyday Elegance, Beautifully Curated" },
      { property: "og:description", content: "Timeless pieces, thoughtful details and a little everyday luxury." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const collectionCards = [
  { title: "Jewellery", copy: "Little pieces, lasting impressions", handle: "jewellery", image: "/images/jewellery-detail.jpg" },
  { title: "Bags", copy: "Beautifully by your side", handle: "bags", image: "/images/bag-detail.jpg" },
  { title: "Accessories", copy: "The art of finishing touches", handle: "accessories", image: "/images/accessories-detail.jpg" },
];

function Index() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const bestsellers = products.filter((product) => product.bestseller).slice(0, 4);
  const newArrivals = products.filter((product) => product.isNew).slice(0, 4);

  function subscribe(event: FormEvent) {
    event.preventDefault();
    if (email.trim()) setSubscribed(true);
  }

  return (
    <main>
      <section className="grid min-h-[690px] lg:grid-cols-[46%_54%]">
        <div className="relative flex items-center px-6 py-16 sm:px-12 lg:px-[8vw] lg:py-24">
          <div className="relative z-10 max-w-xl">
            <p className="eyebrow mb-7 flex items-center gap-3 text-primary"><span className="h-px w-9 bg-primary" /> The everyday edit · 01</p>
            <h1 className="editorial-title text-[3.65rem] sm:text-7xl xl:text-[5.4rem]">Everyday elegance.<br /><em className="font-normal text-primary">Beautifully</em> curated.</h1>
            <p className="mt-7 max-w-md text-sm leading-7 text-muted-foreground sm:text-[0.95rem]">Discover timeless pieces designed to elevate your everyday style.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/collections/$handle" params={{ handle: "all" }} className="luxury-button">Shop now <ArrowRight className="size-4" /></Link>
              <Link to="/about" className="luxury-button-outline">Our story</Link>
            </div>
          </div>
          <span className="absolute bottom-8 left-6 hidden text-[0.55rem] uppercase tracking-[0.3em] text-muted-foreground lg:block lg:left-12">Thoughtfully chosen · Effortlessly worn</span>
        </div>
        <div className="relative min-h-[520px] overflow-hidden bg-secondary lg:min-h-full">
          <img src="/images/alorii-hero.jpg" alt="Woman wearing an ivory blouse and sculptural gold jewellery" className="absolute inset-0 size-full object-cover object-center" fetchPriority="high" />
          <div className="absolute bottom-6 right-6 bg-background/95 px-5 py-4 backdrop-blur-sm sm:bottom-10 sm:right-10">
            <p className="eyebrow text-[0.55rem] text-primary">Wear the feeling</p>
            <Link to="/collections/$handle" params={{ handle: "jewellery" }} className="mt-2 flex items-center gap-5 font-display text-xl">Discover jewellery <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-[1400px] divide-y px-6 py-6 sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:px-12">
          <div className="flex items-center justify-center gap-3 py-3 text-[0.65rem] uppercase tracking-[0.12em]"><Package className="size-4 text-primary" strokeWidth={1.5} /> Free delivery over £75</div>
          <div className="flex items-center justify-center gap-3 py-3 text-[0.65rem] uppercase tracking-[0.12em]"><RotateCcw className="size-4 text-primary" strokeWidth={1.5} /> Easy 30-day returns</div>
          <div className="flex items-center justify-center gap-3 py-3 text-[0.65rem] uppercase tracking-[0.12em]"><Sparkles className="size-4 text-primary" strokeWidth={1.5} /> Thoughtfully packaged</div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mb-10 flex items-end justify-between gap-6">
          <div><p className="eyebrow text-primary">Find your beautiful</p><h2 className="editorial-title mt-4 text-5xl sm:text-6xl">Shop by collection</h2></div>
          <Link to="/collections/$handle" params={{ handle: "all" }} className="hidden border-b border-foreground pb-1 text-[0.65rem] font-semibold uppercase tracking-[0.14em] sm:block">View all</Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {collectionCards.map((collection, index) => (
            <Link key={collection.handle} to="/collections/$handle" params={{ handle: collection.handle }} className={`group relative overflow-hidden ${index === 1 ? "md:mt-12" : ""}`}>
              <div className="aspect-[4/5] overflow-hidden bg-secondary"><img src={collection.image} alt={collection.title} loading="lazy" className="size-full object-cover transition duration-700 group-hover:scale-105" /></div>
              <div className="absolute inset-x-4 bottom-4 bg-background/95 px-5 py-5 text-center backdrop-blur-sm transition-colors group-hover:bg-primary group-hover:text-primary-foreground sm:inset-x-6 sm:bottom-6">
                <h3 className="font-display text-3xl">{collection.title}</h3><p className="mt-1 text-[0.6rem] uppercase tracking-[0.13em] opacity-65">{collection.copy}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-card py-20 lg:py-28">
        <div className="mx-auto max-w-[1500px] px-5 sm:px-8 lg:px-12">
          <div className="text-center"><p className="eyebrow text-primary">Your favourites</p><h2 className="editorial-title mt-4 text-5xl sm:text-6xl">Most-loved pieces</h2><p className="mx-auto mt-5 max-w-lg text-sm leading-6 text-muted-foreground">The little luxuries that have found a place in everyday routines.</p></div>
          <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">{bestsellers.map((product) => <ProductCard key={product.id} product={product} />)}</div>
          <div className="mt-12 text-center"><Link to="/collections/$handle" params={{ handle: "best-sellers" }} className="luxury-button-outline">Shop best sellers</Link></div>
        </div>
      </section>

      <section className="relative min-h-[520px] overflow-hidden">
        <img src="/images/bag-detail.jpg" alt="The Sienna bag styled with a cream dress" loading="lazy" className="absolute inset-0 size-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 bg-primary/25" />
        <div className="relative mx-auto flex min-h-[520px] max-w-[1500px] items-center px-6 py-16 sm:px-12">
          <div className="max-w-md bg-background p-8 sm:p-12">
            <p className="eyebrow text-primary">The season’s edit</p><h2 className="editorial-title mt-4 text-5xl sm:text-6xl">Made for your<br /><em>golden hours.</em></h2>
            <p className="mt-5 text-sm leading-7 text-muted-foreground">Soft neutrals, sculptural shapes and pieces that go wherever the day takes you.</p>
            <Link to="/collections/$handle" params={{ handle: "new-arrivals" }} className="luxury-button mt-7">Explore new arrivals</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="flex items-end justify-between gap-5"><div><p className="eyebrow text-primary">Just landed</p><h2 className="editorial-title mt-4 text-5xl sm:text-6xl">New, and lovely</h2></div><Link to="/collections/$handle" params={{ handle: "new-arrivals" }} className="hidden items-center gap-3 text-[0.65rem] font-semibold uppercase tracking-[0.14em] sm:flex">Shop new in <ArrowRight className="size-4" /></Link></div>
        <div className="mt-12 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-5 lg:grid-cols-4">{newArrivals.map((product) => <ProductCard key={product.id} product={product} />)}</div>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto grid max-w-[1500px] lg:grid-cols-2">
          <div className="min-h-[480px] lg:min-h-[650px]"><img src="/images/alorii-story.jpg" alt="A considered ALORII arrangement of jewellery and everyday objects" loading="lazy" className="size-full object-cover" /></div>
          <div className="flex items-center px-6 py-16 sm:px-12 lg:px-[8%]">
            <div className="max-w-lg"><p className="eyebrow text-primary">The heart of ALORII</p><h2 className="editorial-title mt-5 text-5xl sm:text-6xl">Beauty in the<br /><em>little details.</em></h2><p className="mt-7 text-sm leading-7 text-muted-foreground">At Alorii, we believe that everyday elegance is found in the little details. From timeless jewellery to carefully curated accessories, our collection is designed to bring beauty, confidence and effortless style into everyday life.</p><Link to="/about" className="mt-8 inline-flex items-center gap-4 border-b border-foreground pb-2 text-[0.65rem] font-semibold uppercase tracking-[0.16em]">Discover our story <ArrowRight className="size-4" /></Link></div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1500px] px-5 py-20 sm:px-8 lg:px-12 lg:py-24">
        <div className="text-center"><p className="eyebrow text-primary">Share your ALORII</p><h2 className="editorial-title mt-4 text-5xl">Everyday, beautifully</h2><p className="mt-4 text-xs text-muted-foreground">Follow along @alorii</p></div>
        <div className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {["aurelia-hoops.jpg", "alorii-hero.jpg", "colette-scarf.jpg", "lumiere-candle.jpg", "noa-sunglasses.jpg", "elise-tote.jpg"].map((image) => <div key={image} className="aspect-square overflow-hidden bg-secondary"><img src={`/images/${image}`} alt="ALORII everyday style inspiration" loading="lazy" className="size-full object-cover transition duration-500 hover:scale-105" /></div>)}
        </div>
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto max-w-2xl px-6 py-20 text-center lg:py-24">
          <p className="eyebrow text-primary">A note from us</p><h2 className="editorial-title mt-4 text-5xl sm:text-6xl">A little beauty,<br /><em>delivered.</em></h2><p className="mx-auto mt-5 max-w-md text-sm leading-6 text-muted-foreground">Be first to discover new pieces, thoughtful edits and everyday inspiration.</p>
          {subscribed ? <p className="mx-auto mt-8 max-w-md border border-primary bg-background p-5 text-sm leading-6">Thank you. Newsletter sign-up will be connected when your store goes live.</p> : <form onSubmit={subscribe} className="mx-auto mt-8 flex max-w-lg border-b border-foreground"><input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email address" aria-label="Email address" className="min-w-0 flex-1 bg-transparent px-1 py-4 text-sm outline-none placeholder:text-muted-foreground" /><button type="submit" className="cursor-pointer px-3 text-[0.65rem] font-semibold uppercase tracking-[0.15em]">Join us</button></form>}
          <p className="mt-4 text-[0.6rem] text-muted-foreground">Preview form only — no email is sent or stored.</p>
        </div>
      </section>
    </main>
  );
}
