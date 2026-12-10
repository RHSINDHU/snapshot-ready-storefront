import { Link } from "@tanstack/react-router";
import { Instagram, Facebook } from "lucide-react";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="mx-auto grid max-w-[1500px] gap-12 px-6 py-16 sm:px-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-12 lg:py-20">
        <div>
          <Link to="/" aria-label="ALORII home" className="inline-block"><Logo className="h-12 w-40" /></Link>
          <p className="mt-5 max-w-xs font-display text-2xl italic leading-7 opacity-85">Everyday elegance.<br />Beautifully curated.</p>
          <div className="mt-7 flex gap-3">
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram" className="border border-primary-foreground/25 p-2.5 transition-colors hover:bg-primary-foreground hover:text-primary"><Instagram className="size-4" strokeWidth={1.5} /></a>
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" className="border border-primary-foreground/25 p-2.5 transition-colors hover:bg-primary-foreground hover:text-primary"><Facebook className="size-4" strokeWidth={1.5} /></a>
          </div>
        </div>
        <div>
          <h2 className="eyebrow text-primary-foreground">Shop</h2>
          <ul className="mt-5 space-y-3 text-sm opacity-80">
            <li><Link to="/collections/$handle" params={{ handle: "new-arrivals" }} className="hover:opacity-70">New Arrivals</Link></li>
            <li><Link to="/collections/$handle" params={{ handle: "best-sellers" }} className="hover:opacity-70">Best Sellers</Link></li>
            <li><Link to="/collections/$handle" params={{ handle: "jewellery" }} className="hover:opacity-70">Jewellery</Link></li>
            <li><Link to="/collections/$handle" params={{ handle: "bags" }} className="hover:opacity-70">Bags</Link></li>
            <li><Link to="/collections/$handle" params={{ handle: "all" }} className="hover:opacity-70">Shop All</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-primary-foreground">Here to help</h2>
          <ul className="mt-5 space-y-3 text-sm opacity-80">
            <li><Link to="/customer-care/$page" params={{ page: "contact" }} className="hover:opacity-70">Contact Us</Link></li>
            <li><Link to="/customer-care/$page" params={{ page: "shipping" }} className="hover:opacity-70">Shipping & Delivery</Link></li>
            <li><Link to="/customer-care/$page" params={{ page: "returns" }} className="hover:opacity-70">Returns & Exchanges</Link></li>
            <li><Link to="/customer-care/$page" params={{ page: "privacy" }} className="hover:opacity-70">Privacy Policy</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="eyebrow text-primary-foreground">Visit with us</h2>
          <p className="mt-5 text-sm leading-7 opacity-80">Thoughtful pieces, personal touches and a little everyday beauty.</p>
          <Link to="/about" className="mt-5 inline-block border-b border-primary-foreground/60 pb-1 text-xs uppercase tracking-[0.14em]">Our story</Link>
        </div>
      </div>
      <div className="border-t border-primary-foreground/15">
        <div className="mx-auto flex max-w-[1500px] flex-col gap-2 px-6 py-5 text-[0.65rem] uppercase tracking-[0.12em] opacity-55 sm:flex-row sm:items-center sm:justify-between lg:px-12">
          <p>© 2026 ALORII. Design preview.</p>
          <p>Made for your everyday beautiful.</p>
        </div>
      </div>
    </footer>
  );
}
