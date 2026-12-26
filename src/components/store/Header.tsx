import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useCart } from "@/lib/cart";
import { SearchDialog } from "./SearchDialog";

const navigation = [
  { label: "Home", to: "/" as const },
  { label: "New Arrivals", to: "/collections/$handle", handle: "new-arrivals" },
  { label: "Jewellery", to: "/collections/$handle", handle: "jewellery" },
  { label: "Bags", to: "/collections/$handle", handle: "bags" },
  { label: "Accessories", to: "/collections/$handle", handle: "accessories" },
  { label: "Lifestyle", to: "/collections/$handle", handle: "lifestyle" },
  { label: "About", to: "/about" as const },
];

export function Header() {
  const { count, setIsOpen } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <>
      <div className="bg-primary px-4 py-2.5 text-center text-primary-foreground">
        <Link to="/customer-care/$page" params={{ page: "shipping" }} className="eyebrow text-[0.6rem] tracking-[0.18em] hover:opacity-75">
          Complimentary delivery on orders over £75
        </Link>
      </div>
      <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-[4.75rem] max-w-[1500px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <div className="flex flex-1 items-center lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <button aria-label="Open menu" className="-ml-2 cursor-pointer p-2 transition-opacity hover:opacity-60">
                  <Menu className="size-5" strokeWidth={1.5} />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[88%] max-w-sm gap-0 bg-background p-0">
                <SheetHeader className="border-b px-7 py-7 text-left">
                  <SheetTitle className="font-display text-3xl font-medium tracking-[0.18em]">ALORII</SheetTitle>
                  <SheetDescription className="text-[0.65rem] uppercase tracking-[0.14em]">Everyday elegance, beautifully curated</SheetDescription>
                </SheetHeader>
                <nav className="flex flex-col px-7 py-5">
                  {navigation.map((item) => (
                    <SheetClose asChild key={item.label}>
                      {"handle" in item ? (
                        <Link to={item.to} params={{ handle: item.handle }} className="border-b py-4 font-display text-2xl transition-colors hover:text-gold">
                          {item.label}
                        </Link>
                      ) : (
                        <Link to={item.to} className="border-b py-4 font-display text-2xl transition-colors hover:text-gold">{item.label}</Link>
                      )}
                    </SheetClose>
                  ))}
                  <SheetClose asChild>
                    <Link to="/collections/$handle" params={{ handle: "sunglasses" }} className="border-b py-4 font-display text-2xl hover:text-gold">Sunglasses</Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Link to="/collections/$handle" params={{ handle: "best-sellers" }} className="border-b py-4 font-display text-2xl hover:text-gold">Best Sellers</Link>
                  </SheetClose>
                </nav>
              </SheetContent>
            </Sheet>
          </div>

          <Link to="/" aria-label="ALORII home" className="flex items-center lg:flex-1">
            <img src="/logo-wordmark.png" alt="ALORII" className="h-8 w-auto" />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 lg:flex xl:gap-8">
            {navigation.map((item) =>
              "handle" in item ? (
                <Link key={item.label} to={item.to} params={{ handle: item.handle }} className="relative py-2 text-[0.66rem] font-semibold uppercase tracking-[0.12em] after:absolute after:inset-x-0 after:bottom-0 after:mx-auto after:h-px after:w-0 after:bg-gold after:transition-all hover:after:w-full">
                  {item.label}
                </Link>
              ) : (
                <Link key={item.label} to={item.to} className="relative py-2 text-[0.66rem] font-semibold uppercase tracking-[0.12em] after:absolute after:inset-x-0 after:bottom-0 after:mx-auto after:h-px after:w-0 after:bg-gold after:transition-all hover:after:w-full">
                  {item.label}
                </Link>
              ),
            )}
          </nav>

          <div className="flex flex-1 items-center justify-end gap-0.5 sm:gap-2">
            <button aria-label="Search" onClick={() => setSearchOpen(true)} className="cursor-pointer p-2 transition-opacity hover:opacity-55">
              <Search className="size-[1.1rem]" strokeWidth={1.5} />
            </button>
            <button aria-label="Account" onClick={() => setAccountOpen(true)} className="hidden cursor-pointer p-2 transition-opacity hover:opacity-55 sm:block">
              <UserRound className="size-[1.1rem]" strokeWidth={1.5} />
            </button>
            <button aria-label={`Shopping bag with ${count} items`} onClick={() => setIsOpen(true)} className="relative cursor-pointer p-2 transition-opacity hover:opacity-55">
              <ShoppingBag className="size-[1.1rem]" strokeWidth={1.5} />
              {count > 0 && <span className="absolute right-0 top-0 flex size-4 items-center justify-center rounded-full bg-accent text-[0.55rem] font-bold text-accent-foreground">{count}</span>}
            </button>
          </div>
        </div>
      </header>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
      <Dialog open={accountOpen} onOpenChange={setAccountOpen}>
        <DialogContent className="max-w-md rounded-none border-border bg-background p-8 sm:p-10">
          <DialogHeader>
            <p className="eyebrow text-gold">Your ALORII</p>
            <DialogTitle className="font-display text-4xl font-medium tracking-tight">A more personal edit</DialogTitle>
            <DialogDescription className="pt-3 leading-6">
              Customer accounts will be available when the store is connected. You can still explore every piece and use your shopping bag in this preview.
            </DialogDescription>
          </DialogHeader>
          <button onClick={() => setAccountOpen(false)} className="luxury-button mt-4 w-full">Continue exploring</button>
        </DialogContent>
      </Dialog>
    </>
  );
}
