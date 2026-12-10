import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Mail } from "lucide-react";

const pages = {
  contact: { title: "Contact ALORII", eyebrow: "We’re here to help", intro: "Questions about a piece, your order or simply choosing something lovely? We’d love to hear from you.", sections: [{ heading: "Say hello", body: "For this design preview, customer messages are not connected yet. When the boutique launches, you’ll be able to reach our care team here." }, { heading: "Preview contact", body: "hello@alorii.com · Monday to Friday, 9am–5pm" }] },
  shipping: { title: "Shipping & Delivery", eyebrow: "From us to you", intro: "Beautifully packaged and on its way. These delivery details are sample policies for the ALORII design preview.", sections: [{ heading: "Standard delivery", body: "£4.95, or complimentary when your order is £75 or more. Final destinations and delivery times will be confirmed before launch." }, { heading: "Thoughtful packaging", body: "Every ALORII order is imagined arriving carefully wrapped, whether it’s a gift for someone special or a little something for you." }] },
  returns: { title: "Returns & Exchanges", eyebrow: "Shop with confidence", intro: "We want you to love every piece. This design preview proposes a simple 30-day return window.", sections: [{ heading: "30-day returns", body: "Unworn pieces in their original condition and packaging can be proposed for return within 30 days of delivery. Final terms and exclusions will be confirmed before launch." }, { heading: "Starting a return", body: "Returns are not connected in this preview. Once launched, you’ll be able to contact our care team with your order details for help." }] },
  privacy: { title: "Privacy Policy", eyebrow: "Your information", intro: "A clear summary of how this design preview handles information.", sections: [{ heading: "Your shopping bag", body: "Your preview shopping bag is stored only in your browser on this device. It is not sent to ALORII or any third party." }, { heading: "No payments or accounts", body: "Checkout, payments, accounts and newsletter sign-up are not connected. This preview never collects card details, passwords or email addresses." }] },
} as const;

type PageKey = keyof typeof pages;

export const Route = createFileRoute("/customer-care/$page")({
  loader: ({ params }) => { const content = pages[params.page as PageKey]; if (!content) throw notFound(); return { content }; },
  head: ({ loaderData }) => { const title = loaderData?.content.title ?? "Customer Care"; return { meta: [{ title: `${title} | ALORII` }, { name: "description", content: loaderData?.content.intro ?? "ALORII customer care information." }, { property: "og:title", content: `${title} | ALORII` }, { property: "og:description", content: loaderData?.content.intro ?? "ALORII customer care information." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }; },
  component: CarePage,
});

function CarePage() {
  const { content } = Route.useLoaderData();
  return <main><section className="border-b bg-secondary px-6 py-20 text-center"><p className="eyebrow text-primary">{content.eyebrow}</p><h1 className="editorial-title mt-5 text-6xl sm:text-7xl">{content.title}</h1><p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-muted-foreground">{content.intro}</p></section><section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">{content.sections.map((section) => <div key={section.heading} className="border-b py-8 first:pt-0"><h2 className="font-display text-3xl">{section.heading}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">{section.body}</p></div>)}<div className="mt-10 bg-card p-8 text-center"><Mail className="mx-auto size-5 text-primary" strokeWidth={1.5} /><h2 className="mt-4 font-display text-3xl">Still browsing?</h2><p className="mt-2 text-sm text-muted-foreground">There’s something beautiful waiting in the collection.</p><Link to="/collections/$handle" params={{ handle: "all" }} className="luxury-button-outline mt-6">Explore ALORII</Link></div></section></main>;
}
