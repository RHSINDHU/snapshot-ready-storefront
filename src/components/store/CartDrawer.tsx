import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { LockKeyhole, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatPrice } from "@/data/products";
import { FREE_SHIPPING_THRESHOLD, useCart } from "@/lib/cart";

export function CartDrawer() {
  const { items, count, subtotal, shipping, total, isOpen, setIsOpen, removeItem, updateQuantity } = useCart();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="flex w-[92%] max-w-md flex-col gap-0 bg-background p-0">
          <SheetHeader className="border-b px-6 py-6 text-left">
            <SheetTitle className="font-display text-3xl font-medium">Your shopping bag <span className="text-lg text-muted-foreground">({count})</span></SheetTitle>
            <SheetDescription className="text-xs">Your selections are saved on this device.</SheetDescription>
          </SheetHeader>
          {items.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
              <ShoppingBag className="size-9 text-primary" strokeWidth={1} />
              <h2 className="mt-6 font-display text-3xl">Your bag is waiting</h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">Discover something beautiful to make it yours.</p>
              <SheetClose asChild><Link to="/collections/$handle" params={{ handle: "all" }} className="luxury-button mt-7">Explore the collection</Link></SheetClose>
            </div>
          ) : (
            <>
              <div className="border-b px-6 py-4">
                <p className="text-center text-[0.68rem] leading-5 text-muted-foreground">
                  {remaining > 0 ? <>You’re <span className="font-semibold text-foreground">{formatPrice(remaining)}</span> away from complimentary delivery.</> : "Complimentary delivery is yours."}
                </p>
                <div className="mt-3 h-1 overflow-hidden bg-secondary"><div className="h-full bg-primary transition-all" style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }} /></div>
              </div>
              <div className="flex-1 overflow-y-auto px-6">
                {items.map((item) => (
                  <div key={item.key} className="flex gap-4 border-b py-5">
                    <Link to="/products/$slug" params={{ slug: item.product.slug }} onClick={() => setIsOpen(false)} className="shrink-0">
                      <img src={item.product.image} alt={item.product.name} className="aspect-[4/5] w-24 object-cover" />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div><Link to="/products/$slug" params={{ slug: item.product.slug }} onClick={() => setIsOpen(false)} className="font-display text-xl leading-tight hover:text-primary">{item.product.name}</Link><p className="mt-1 text-[0.62rem] text-muted-foreground">{item.color}{item.size ? ` · ${item.size}` : ""}</p></div>
                        <button aria-label={`Remove ${item.product.name}`} onClick={() => removeItem(item.key)} className="cursor-pointer p-1 text-muted-foreground hover:text-destructive"><Trash2 className="size-3.5" strokeWidth={1.5} /></button>
                      </div>
                      <div className="mt-auto flex items-end justify-between pt-4">
                        <div className="flex h-8 items-center border">
                          <button aria-label={`Decrease ${item.product.name} quantity`} onClick={() => updateQuantity(item.key, item.quantity - 1)} disabled={item.quantity === 1} className="flex h-full w-8 cursor-pointer items-center justify-center disabled:opacity-30"><Minus className="size-3" /></button>
                          <span className="w-7 text-center text-xs">{item.quantity}</span>
                          <button aria-label={`Increase ${item.product.name} quantity`} onClick={() => updateQuantity(item.key, item.quantity + 1)} disabled={item.quantity === 10} className="flex h-full w-8 cursor-pointer items-center justify-center disabled:opacity-30"><Plus className="size-3" /></button>
                        </div>
                        <p className="text-xs font-medium">{formatPrice(item.product.price * item.quantity)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t bg-card px-6 py-5">
                <div className="space-y-2 text-xs"><div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(subtotal)}</span></div><div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span>{shipping === 0 ? "Complimentary" : formatPrice(shipping)}</span></div><div className="flex justify-between border-t pt-3 text-sm font-semibold"><span>Total</span><span>{formatPrice(total)}</span></div></div>
                <button onClick={() => setCheckoutOpen(true)} className="luxury-button mt-5 w-full"><LockKeyhole className="size-3.5" /> Proceed to checkout</button>
                <p className="mt-3 text-center text-[0.6rem] text-muted-foreground">Taxes included. Delivery calculated for this preview.</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="max-w-md rounded-none bg-background p-8 sm:p-10">
          <DialogHeader>
            <p className="eyebrow text-primary">Design preview</p>
            <DialogTitle className="font-display text-4xl font-medium tracking-tight">Checkout isn’t connected yet</DialogTitle>
            <DialogDescription className="pt-3 leading-6">Your shopping bag works and is saved on this device. Secure checkout can be connected when you’re ready to launch; this preview never asks for or stores card details.</DialogDescription>
          </DialogHeader>
          <button onClick={() => { setCheckoutOpen(false); setIsOpen(false); }} className="luxury-button mt-4 w-full">Continue shopping</button>
        </DialogContent>
      </Dialog>
    </>
  );
}
