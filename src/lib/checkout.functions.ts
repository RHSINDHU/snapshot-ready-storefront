import { createServerFn } from '@tanstack/react-start';

export type CheckoutAddress = {
  street_address: string;
  country: string;
  city: string;
  state?: string;
  zip?: string;
};

export type CheckoutLine = {
  product_id: number;
  name: string;
  slug: string;
  unit_price: number;
  quantity: number;
};

export type ShippingOption = {
  id: string;
  provider: string;
  service: string;
  amount: number;
  currency: string;
  estimated_days: number | null;
};

export type ShippingQuote = {
  options: ShippingOption[];
  source: 'shippo' | 'fallback';
};

export type OrderLineSummary = {
  name: string;
  quantity: number;
  unit_price: number;
};

export type PlacedOrder = {
  id: number;
  tracking_number: string;
  total: number;
  currency: string;
  status: string;
  payment_status?: string;
  customer_name?: string;
  products: OrderLineSummary[];
};

export const getShippingRates = createServerFn({ method: 'POST' })
  .validator(
    (input: { address: CheckoutAddress; subtotal: number; itemCount: number }) => input,
  )
  .handler(async ({ data }) => {
    const { quoteShipping } = await import('./checkout.server');
    return quoteShipping(data);
  });

export const submitOrder = createServerFn({ method: 'POST' })
  .validator(
    (input: {
      address: CheckoutAddress;
      contactName: string;
      contactEmail: string;
      contactPhone: string;
      lines: CheckoutLine[];
      shipping: ShippingOption;
    }) => input,
  )
  .handler(async ({ data }) => {
    const { placeOrder } = await import('./checkout.server');
    return placeOrder(data);
  });

// Card payments: creates the order, then a Stripe hosted Checkout session. The
// browser is redirected to the returned URL to pay.
export const startCardCheckout = createServerFn({ method: 'POST' })
  .validator(
    (input: {
      address: CheckoutAddress;
      contactName: string;
      contactEmail: string;
      contactPhone: string;
      lines: CheckoutLine[];
      shipping: ShippingOption;
      successUrl: string;
      cancelUrl: string;
    }) => input,
  )
  .handler(async ({ data }) => {
    const { startCardCheckout: start } = await import('./checkout.server');
    return start(data);
  });

// Confirms a Stripe Checkout session after the browser is redirected back.
export const confirmCardPayment = createServerFn({ method: 'POST' })
  .validator((input: { sessionId: string }) => input)
  .handler(async ({ data }) => {
    const { confirmCardPayment: confirm } = await import('./checkout.server');
    return confirm(data.sessionId);
  });
