import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Gem, Heart, Leaf } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "Our Story | ALORII" }, { name: "description", content: "Discover ALORII, a modern lifestyle and accessories boutique founded on everyday elegance and thoughtful details." }, { property: "og:title", content: "Our Story | ALORII" }, { property: "og:description", content: "Beauty, confidence and effortless style, found in the little details." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: AboutPage,
});

function AboutPage() {
  return <main>
    <section className="grid lg:grid-cols-2">
      <div className="flex items-center px-6 py-20 sm:px-12 lg:px-[9%] lg:py-28"><div className="max-w-xl"><p className="eyebrow text-primary">Our story</p><h1 className="editorial-title mt-5 text-6xl sm:text-7xl">The beauty of<br /><em>everyday things.</em></h1><p className="mt-7 text-sm leading-8 text-muted-foreground">At Alorii, we believe that everyday elegance is found in the little details. From timeless jewellery to carefully curated accessories, our collection is designed to bring beauty, confidence and effortless style into everyday life.</p></div></div>
      <div className="min-h-[520px] lg:min-h-[680px]"><img src="/images/alorii-story.jpg" alt="ALORII's carefully considered world of jewellery and lifestyle pieces" className="size-full object-cover" fetchPriority="high" /></div>
    </section>
    <section className="bg-card px-6 py-20 text-center sm:py-28"><p className="eyebrow text-primary">How it began</p><h2 className="editorial-title mx-auto mt-5 max-w-3xl text-5xl sm:text-6xl">From a love of jewellery to a world of everyday elegance.</h2><p className="mx-auto mt-7 max-w-2xl text-sm leading-8 text-muted-foreground">ALORII began with jewellery: those small, meaningful pieces that become part of you. As that world grew, so did our eye for beautiful things. Today, our boutique brings together accessories and lifestyle pieces with the same belief — luxury should feel personal, timeless and joyfully within reach.</p></section>
    <section className="mx-auto grid max-w-[1300px] gap-10 px-6 py-20 md:grid-cols-3 lg:py-28">
      <div className="text-center"><Gem className="mx-auto size-6 text-primary" strokeWidth={1} /><h2 className="mt-5 font-display text-3xl">Considered, always</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Every piece is chosen for its beauty, versatility and ability to feel at home in your life.</p></div>
      <div className="text-center"><Heart className="mx-auto size-6 text-primary" strokeWidth={1} /><h2 className="mt-5 font-display text-3xl">Approachable luxury</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">Premium in feeling, accessible in spirit. Beautiful things are made to be enjoyed every day.</p></div>
      <div className="text-center"><Leaf className="mx-auto size-6 text-primary" strokeWidth={1} /><h2 className="mt-5 font-display text-3xl">Beyond passing trends</h2><p className="mt-3 text-sm leading-7 text-muted-foreground">We favour lasting shapes, soft palettes and thoughtful details over here-today fashion.</p></div>
    </section>
    <section className="relative min-h-[540px]"><img src="/images/alorii-hero.jpg" alt="The elegant world of ALORII" loading="lazy" className="absolute inset-0 size-full object-cover object-[center_30%]" /><div className="absolute inset-0 bg-primary/35" /><div className="relative flex min-h-[540px] items-center justify-center px-6 text-center text-primary-foreground"><div><p className="eyebrow text-primary-foreground">Make it yours</p><h2 className="editorial-title mt-5 text-6xl sm:text-7xl">Find your everyday<br /><em>beautiful.</em></h2><Link to="/collections/$handle" params={{ handle: "all" }} className="mt-8 inline-flex min-h-12 items-center gap-3 border border-primary-foreground bg-primary-foreground px-7 text-[0.65rem] font-semibold uppercase tracking-[0.16em] text-primary transition-opacity hover:opacity-85">Explore the collection <ArrowRight className="size-4" /></Link></div></div></section>
  </main>;
}
