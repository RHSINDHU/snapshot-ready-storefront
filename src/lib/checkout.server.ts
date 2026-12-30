import { apiBase, shopSlug } from './catalog.server';
import type {
  CheckoutAddress,
  CheckoutLine,
  PlacedOrder,
  ShippingOption,
  ShippingQuote,
} from './checkout.functions';

// Used only when the API (and therefore Shippo) is unreachable, so the
// storefront can still present a checkout with sensible delivery options.
const FALLBACK_OPTIONS: ShippingOption[] = [
  {
    id: 'local-standard',
    provider: 'ALORII',
    service: 'Standard Delivery (3–5 days)',
    amount: 5,
    currency: 'GBP',
    estimated_days: 5,
  },
  {
    id: 'local-express',
    provider: 'ALORII',
    service: 'Express Delivery (1–2 days)',
    amount: 12,
    currency: 'GBP',
    estimated_days: 2,
  },
];

async function readJson<T>(
  url: string,
  init: { method?: string; headers?: Record<string, string>; body?: string } = {},
): Promise<T> {
  const response = await fetch(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: init.body } : {}),
    headers: init.headers ?? {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) {
    throw new Error(`Store API ${url} responded ${response.status}`);
  }
  return (await response.json()) as T;
}

// The storefront is pinned to a single shop; resolve its id server-side rather
// than trusting the browser.
async function resolveShopId(): Promise<number | null> {
  const shops = await readJson<any[] | { data?: any[] }>(`${apiBase()}/shops?limit=100`);
  const list = Array.isArray(shops) ? shops : shops?.data ?? [];
  const shop = list.find((entry) => entry?.slug === shopSlug()) ?? list[0];
  return shop?.id ?? null;
}

// Quotes delivery options for the destination address via the API, which asks
// Shippo for live carrier rates and falls back to fixed classes.
export async function quoteShipping(input: {
  address: CheckoutAddress;
  subtotal: number;
  itemCount: number;
}): Promise<ShippingQuote> {
  try {
    const payload = await readJson<{ rates: ShippingOption[]; source: 'shippo' | 'fallback' }>(
      `${apiBase()}/shippings/rates`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address_to: {
            street_address: input.address.street_address,
            country: input.address.country,
            city: input.address.city,
            state: input.address.state ?? '',
            zip: input.address.zip ?? '',
          },
          subtotal: input.subtotal,
          item_count: input.itemCount,
        }),
      },
    );
    if (payload?.rates?.length) {
      return { options: payload.rates, source: payload.source ?? 'shippo' };
    }
    return { options: FALLBACK_OPTIONS, source: 'fallback' };
  } catch (error) {
    console.error(
      'Shipping quote unavailable:',
      error instanceof Error ? error.message : error,
    );
    return { options: FALLBACK_OPTIONS, source: 'fallback' };
  }
}

// The storefront prices and charges in GBP.
const DEFAULT_CURRENCY = 'GBP';

type OrderRequest = {
  address: CheckoutAddress;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  lines: CheckoutLine[];
  shipping: ShippingOption;
};

function apiAddress(address: CheckoutAddress) {
  return {
    street_address: address.street_address,
    country: address.country,
    city: address.city,
    state: address.state ?? '',
    zip: address.zip ?? '',
  };
}

function mapOrder(
  order: any,
  lines: CheckoutLine[],
  fallbackTotal: number,
  currency: string,
): PlacedOrder {
  const products =
    Array.isArray(order?.products) && order.products.length
      ? order.products.map((product: any) => ({
          name: String(product?.name ?? 'Item'),
          quantity: Number(product?.pivot?.order_quantity ?? 1),
          unit_price: Number(
            product?.pivot?.unit_price ?? product?.price ?? 0,
          ),
        }))
      : lines.map((line) => ({
          name: line.name,
          quantity: line.quantity,
          unit_price: line.unit_price,
        }));

  return {
    id: Number(order?.id ?? 0),
    tracking_number: String(order?.tracking_number ?? ''),
    total: Number(order?.total ?? fallbackTotal),
    currency,
    status: String(order?.order_status ?? 'order-pending'),
    products,
    ...(order?.payment_status
      ? { payment_status: String(order.payment_status) }
      : {}),
    ...(order?.customer_name
      ? { customer_name: String(order.customer_name) }
      : {}),
  };
}

// Creates the order in the ALORII admin. Card orders start unpaid and are
// settled by the Stripe Checkout session; COD orders are payable on delivery.
async function postOrder(
  input: OrderRequest,
  paymentGateway: 'CASH_ON_DELIVERY' | 'STRIPE',
) {
  const shopId = await resolveShopId();
  const amount = input.lines.reduce(
    (sum, line) => sum + line.unit_price * line.quantity,
    0,
  );
  const deliveryFee = input.shipping.amount;
  const total = amount + deliveryFee;
  const address = apiAddress(input.address);

  const order = await readJson<any>(`${apiBase()}/orders`, {
    method: 'POST',
    body: JSON.stringify({
      ...(shopId ? { shop_id: shopId } : {}),
      customer_name: input.contactName,
      customer_contact: input.contactEmail || input.contactPhone,
      products: input.lines.map((line) => ({
        product_id: line.product_id,
        order_quantity: line.quantity,
        unit_price: line.unit_price,
        subtotal: line.unit_price * line.quantity,
      })),
      amount,
      sales_tax: 0,
      total,
      paid_total: total,
      delivery_fee: deliveryFee,
      delivery_time: input.shipping.service,
      logistics_provider: input.shipping.provider,
      payment_gateway: paymentGateway,
      shipping_address: address,
      billing_address: address,
      language: 'en',
    }),
  });

  return { order, total };
}

// Creates a real cash-on-delivery order in the ALORII admin.
export async function placeOrder(input: OrderRequest): Promise<PlacedOrder> {
  const { order, total } = await postOrder(input, 'CASH_ON_DELIVERY');
  return mapOrder(order, input.lines, total, input.shipping.currency);
}

// Creates the order, then asks the API for a Stripe hosted Checkout session the
// browser should be redirected to.
export async function startCardCheckout(
  input: OrderRequest & { successUrl: string; cancelUrl: string },
): Promise<{ url: string; order: PlacedOrder }> {
  const { order, total } = await postOrder(input, 'STRIPE');
  const session = await readJson<{ url: string; session_id: string }>(
    `${apiBase()}/orders/checkout-session`,
    {
      method: 'POST',
      body: JSON.stringify({
        order_id: Number(order?.id),
        currency: input.shipping.currency || DEFAULT_CURRENCY,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      }),
    },
  );

  return {
    url: session.url,
    order: mapOrder(order, input.lines, total, input.shipping.currency),
  };
}

// Confirms a Stripe Checkout session after the browser returns, and reports
// whether the order was paid.
export async function confirmCardPayment(
  sessionId: string,
): Promise<{ paid: boolean; order: PlacedOrder | null }> {
  const result = await readJson<{ paid: boolean; order: any }>(
    `${apiBase()}/orders/verify-payment`,
    { method: 'POST', body: JSON.stringify({ session_id: sessionId }) },
  );

  return {
    paid: Boolean(result?.paid),
    order: result?.order
      ? mapOrder(
          result.order,
          [],
          Number(result.order?.total ?? 0),
          DEFAULT_CURRENCY,
        )
      : null,
  };
}
