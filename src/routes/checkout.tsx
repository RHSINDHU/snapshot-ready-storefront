import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, CheckCircle2, Loader2, LockKeyhole, Truck } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPrice } from "@/data/products";
import { FREE_SHIPPING_THRESHOLD, useCart } from "@/lib/cart";
import {
  confirmCardPayment,
  getShippingRates,
  startCardCheckout,
  submitOrder,
  type CheckoutAddress,
  type PlacedOrder,
  type ShippingOption,
} from "@/lib/checkout.functions";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout | ALORII" },
      {
        name: "description",
        content: "Complete your ALORII order with live delivery options and secure checkout.",
      },
    ],
  }),
  component: CheckoutPage,
});

const COUNTRIES: { code: string; name: string }[] = [
  { code: "GB", name: "United Kingdom" },
  { code: "IE", name: "Ireland" },
  { code: "US", name: "United States" },
  { code: "CA", name: "Canada" },
  { code: "AU", name: "Australia" },
  { code: "NZ", name: "New Zealand" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "BE", name: "Belgium" },
  { code: "CH", name: "Switzerland" },
  { code: "SE", name: "Sweden" },
  { code: "DK", name: "Denmark" },
  { code: "NO", name: "Norway" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SG", name: "Singapore" },
  { code: "IN", name: "India" },
  { code: "JP", name: "Japan" },
];

type FormState = {
  name: string;
  email: string;
  phone: string;
  street_address: string;
  city: string;
  state: string;
  zip: string;
  country: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  email: "",
  phone: "",
  street_address: "",
  city: "",
  state: "",
  zip: "",
  country: "GB",
};

const fieldClass = "h-12 rounded-none border bg-background px-4 text-sm";

function CheckoutPage() {
  const { items, subtotal, count, clear } = useCart();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [options, setOptions] = useState<ShippingOption[] | null>(null);
  const [quoteSource, setQuoteSource] = useState<"shippo" | "fallback" | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingRates, setLoadingRates] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const [payment, setPayment] = useState<"cod" | "card">("cod");

  // Returning from Stripe hosted Checkout: confirm the session server-side.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    const status = params.get("status");

    if (status === "cancelled") {
      toast.error("Card payment was cancelled. Your bag is still saved.");
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    if (!sessionId) return;

    let active = true;
    (async () => {
      try {
        const result = await confirmCardPayment({ data: { sessionId } });
        if (!active) return;
        if (result.paid && result.order) {
          setPlaced(result.order);
          clear();
          toast.success("Card payment received. Thank you.");
        } else {
          toast.error("We couldn't confirm that payment. Please contact us.");
        }
      } catch {
        toast.error("We couldn't confirm that payment. Please contact us.");
      } finally {
        window.history.replaceState({}, "", window.location.pathname);
      }
    })();

    return () => {
      active = false;
    };
    // Runs once on mount — the session id lives in the URL, not in state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const selected = useMemo(
    () => options?.find((option) => option.id === selectedId) ?? null,
    [options, selectedId],
  );
  const shippingAmount = freeShipping ? 0 : (selected?.amount ?? 0);
  const shippingCurrency = selected?.currency ?? "GBP";
  const total = subtotal + shippingAmount;

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  const addressReady =
    form.street_address.trim().length > 2 &&
    form.city.trim().length > 1 &&
    form.zip.trim().length > 1 &&
    form.country.trim().length === 2;

  const contactReady = form.name.trim().length > 1 && /\S+@\S+\.\S+/.test(form.email);

  async function fetchRates() {
    if (!addressReady) {
      toast.error("Add a delivery address first so we can quote carriers.");
      return;
    }
    setLoadingRates(true);
    try {
      const address: CheckoutAddress = {
        street_address: form.street_address,
        country: form.country,
        city: form.city,
        state: form.state,
        zip: form.zip,
      };
      const quote = await getShippingRates({
        data: { address, subtotal, itemCount: count },
      });
      setOptions(quote.options);
      setQuoteSource(quote.source);
      setSelectedId((current) => {
        if (current && quote.options.some((option) => option.id === current)) return current;
        return quote.options[0]?.id ?? null;
      });
      if (quote.options.length) {
        toast.success(
          quote.source === "shippo"
            ? "Live carrier rates loaded."
            : "Delivery options loaded.",
        );
      }
    } catch {
      toast.error("We couldn't load delivery options. Please try again.");
    } finally {
      setLoadingRates(false);
    }
  }

  async function placeOrder() {
    if (!contactReady) {
      toast.error("Please add your name and a valid email address.");
      return;
    }
    if (!selected) {
      toast.error("Please choose a delivery option.");
      return;
    }
    setPlacing(true);
    try {
      const address: CheckoutAddress = {
        street_address: form.street_address,
        country: form.country,
        city: form.city,
        state: form.state,
        zip: form.zip,
      };
      const lines = items.map((item) => ({
        product_id: Number(item.product.id) || 0,
        name: item.product.name,
        slug: item.product.slug,
        unit_price: item.product.price,
        quantity: item.quantity,
      }));
      const shipping = { ...selected, amount: shippingAmount };

      if (payment === "card") {
        const origin = window.location.origin;
        const { url } = await startCardCheckout({
          data: {
            address,
            contactName: form.name,
            contactEmail: form.email,
            contactPhone: form.phone,
            lines,
            shipping,
            successUrl: `${origin}/checkout?status=success&session_id={CHECKOUT_SESSION_ID}`,
            cancelUrl: `${origin}/checkout?status=cancelled`,
          },
        });
        setRedirecting(true);
        toast.success("Redirecting to secure card payment…");
        window.location.href = url;
        return;
      }

      const order = await submitOrder({
        data: {
          address,
          contactName: form.name,
          contactEmail: form.email,
          contactPhone: form.phone,
          lines,
          shipping,
        },
      });
      setPlaced(order);
      clear();
      toast.success("Order placed. Thank you.");
    } catch {
      toast.error(
        payment === "card"
          ? "We couldn't start card payment. Please try again."
          : "We couldn't place your order. Please try again.",
      );
    } finally {
      if (payment !== "card") setPlacing(false);
    }
  }

  if (placed) {
    const buyer = (placed.customer_name || form.name).trim();
    const paidByCard = placed.payment_status === "payment-success";
    return (
      <main className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8">
        <CheckCircle2 className="mx-auto size-10 text-gold" strokeWidth={1.2} />
        <p className="eyebrow mt-6 text-gold">Order confirmed</p>
        <h1 className="editorial-title mt-4 text-5xl sm:text-6xl">Thank you, {buyer.split(" ")[0] || "friend"}.</h1>
        <p className="mt-5 text-sm leading-6 text-muted-foreground">
          Your order <span className="font-medium text-foreground">{placed.tracking_number}</span> is confirmed.{" "}
          {form.email ? `We’ll send updates to ${form.email}.` : "We’ll email your updates shortly."}
        </p>
        <p className="mt-2 text-xs uppercase tracking-[0.12em] text-muted-foreground">
          {paidByCard ? "Paid by card" : "Payment due on delivery"}
        </p>
        <div className="mx-auto mt-8 max-w-sm border px-6 py-5 text-left text-sm">
          {placed.products.map((line) => (
            <div key={line.name} className="flex justify-between border-b py-2 last:border-b-0">
              <span className="text-muted-foreground">{line.name} × {line.quantity}</span>
              <span>{formatPrice(line.unit_price * line.quantity)}</span>
            </div>
          ))}
          <div className="flex justify-between pt-3 font-semibold">
            <span>Total</span>
            <span>{formatPrice(placed.total, placed.currency)}</span>
          </div>
        </div>
        <Link to="/collections/$handle" params={{ handle: "all" }} className="luxury-button mt-9">
          Continue shopping
        </Link>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-6 text-center">
        <h1 className="editorial-title text-5xl">Your bag is empty</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          Add a piece to your bag before checking out.
        </p>
        <Link to="/collections/$handle" params={{ handle: "all" }} className="luxury-button mt-8">
          Explore the collection
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 lg:px-12 lg:py-14">
      <Link to="/collections/$handle" params={{ handle: "all" }} className="inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.14em] text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-3.5" /> Continue shopping
      </Link>
      <h1 className="editorial-title mt-5 text-5xl sm:text-6xl">Checkout</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <div className="space-y-10">
          <section>
            <h2 className="font-display text-2xl">Contact</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="name">Full name</Label>
                <Input id="name" className={`mt-2 ${fieldClass}`} value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="Amelia Hart" />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" className={`mt-2 ${fieldClass}`} value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="you@example.com" />
              </div>
              <div>
                <Label htmlFor="phone">Phone</Label>
                <Input id="phone" className={`mt-2 ${fieldClass}`} value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+44 20 7000 0000" />
              </div>
            </div>
          </section>

          <section>
            <h2 className="font-display text-2xl">Delivery address</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="street">Street address</Label>
                <Input id="street" className={`mt-2 ${fieldClass}`} value={form.street_address} onChange={(e) => update("street_address", e.target.value)} placeholder="12 Mount Street" />
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" className={`mt-2 ${fieldClass}`} value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="London" />
              </div>
              <div>
                <Label htmlFor="state">County / State</Label>
                <Input id="state" className={`mt-2 ${fieldClass}`} value={form.state} onChange={(e) => update("state", e.target.value)} placeholder="Greater London" />
              </div>
              <div>
                <Label htmlFor="zip">Postcode / ZIP</Label>
                <Input id="zip" className={`mt-2 ${fieldClass}`} value={form.zip} onChange={(e) => update("zip", e.target.value)} placeholder="W1K 3QB" />
              </div>
              <div>
                <Label htmlFor="country">Country</Label>
                <select id="country" value={form.country} onChange={(e) => update("country", e.target.value)} className={`mt-2 w-full cursor-pointer appearance-none ${fieldClass}`}>
                  {COUNTRIES.map((country) => (
                    <option key={country.code} value={country.code}>{country.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section>
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-2xl">Delivery</h2>
              <button onClick={fetchRates} disabled={loadingRates || !addressReady} className="luxury-button-outline disabled:cursor-not-allowed disabled:opacity-40">
                {loadingRates ? <Loader2 className="size-3.5 animate-spin" /> : <Truck className="size-3.5" />}
                {options ? "Refresh options" : "Get delivery options"}
              </button>
            </div>
            {!addressReady && (
              <p className="mt-3 text-xs text-muted-foreground">Enter your delivery address to see live carrier rates.</p>
            )}
            {options && (
              <div className="mt-5 space-y-3">
                {freeShipping && (
                  <p className="text-xs text-gold">Complimentary delivery applied — orders over {formatPrice(FREE_SHIPPING_THRESHOLD)} ship free.</p>
                )}
                {options.map((option) => {
                  const active = option.id === selectedId;
                  return (
                    <button
                      key={option.id}
                      onClick={() => setSelectedId(option.id)}
                      className={`flex w-full items-center justify-between border px-4 py-3 text-left transition-colors ${active ? "border-gold bg-secondary/50" : "hover:border-foreground/30"}`}
                    >
                      <span>
                        <span className="block text-sm font-medium">{option.service}</span>
                        <span className="mt-0.5 block text-[0.65rem] uppercase tracking-[0.12em] text-muted-foreground">
                          {option.provider}
                          {option.estimated_days ? ` · ${option.estimated_days} day${option.estimated_days === 1 ? "" : "s"}` : ""}
                        </span>
                      </span>
                      <span className="text-sm font-medium">
                        {freeShipping ? "Complimentary" : formatPrice(option.amount, option.currency)}
                      </span>
                    </button>
                  );
                })}
                {quoteSource === "fallback" && (
                  <p className="text-[0.65rem] text-muted-foreground">Showing our standard delivery rates. Live carrier rates resume automatically once Shippo is reachable.</p>
                )}
              </div>
            )}
          </section>

          <section>
            <h2 className="font-display text-2xl">Payment</h2>
            <div className="mt-5 space-y-3">
              <button onClick={() => setPayment("cod")} className={`flex w-full items-center justify-between border px-4 py-3 text-left ${payment === "cod" ? "border-gold bg-secondary/50" : ""}`}>
                <span>
                  <span className="block text-sm font-medium">Cash on delivery</span>
                  <span className="mt-0.5 block text-[0.65rem] text-muted-foreground">Pay when your order arrives.</span>
                </span>
                {payment === "cod" && <CheckCircle2 className="size-4 text-gold" />}
              </button>
              <button onClick={() => setPayment("card")} className={`flex w-full items-center justify-between border px-4 py-3 text-left transition-colors ${payment === "card" ? "border-gold bg-secondary/50" : "hover:border-foreground/30"}`}>
                <span>
                  <span className="block text-sm font-medium">Card (Stripe)</span>
                  <span className="mt-0.5 block text-[0.65rem] text-muted-foreground">Secure hosted checkout — you’ll be redirected to Stripe to pay.</span>
                </span>
                {payment === "card" ? <CheckCircle2 className="size-4 text-gold" /> : <LockKeyhole className="size-4" />}
              </button>
            </div>
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:h-fit">
          <div className="border bg-card p-6">
            <h2 className="font-display text-2xl">Order summary</h2>
            <div className="mt-5 space-y-4">
              {items.map((item) => (
                <div key={item.key} className="flex gap-4">
                  <img src={item.product.image} alt={item.product.name} className="size-16 shrink-0 object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.product.name}</p>
                    <p className="mt-0.5 text-[0.65rem] text-muted-foreground">{item.color}{item.size ? ` · ${item.size}` : ""} · Qty {item.quantity}</p>
                  </div>
                  <p className="text-sm">{formatPrice(item.product.price * item.quantity)}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-2 border-t pt-5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Delivery</span>
                <span>{selected ? (freeShipping ? "Complimentary" : formatPrice(shippingAmount, shippingCurrency)) : "Calculated next"}</span>
              </div>
              <div className="flex justify-between border-t pt-3 text-base font-semibold"><span>Total</span><span>{formatPrice(total)}</span></div>
            </div>
            <button onClick={placeOrder} disabled={placing || redirecting || !selected || !contactReady} className="luxury-button mt-6 w-full disabled:cursor-not-allowed disabled:opacity-40">
              {placing || redirecting ? <Loader2 className="size-3.5 animate-spin" /> : <LockKeyhole className="size-3.5" />}
              {redirecting
                ? "Redirecting to Stripe…"
                : placing
                  ? "Placing order…"
                  : payment === "card"
                    ? "Pay by card"
                    : "Place order"}
            </button>
            <p className="mt-3 text-center text-[0.6rem] text-muted-foreground">
              {payment === "card"
                ? "You'll be redirected to Stripe to complete payment securely."
                : "Your details are used only to fulfil this order."}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
