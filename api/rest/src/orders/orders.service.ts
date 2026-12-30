import exportOrderJson from '@db/order-export.json';
import orderFilesJson from '@db/order-files.json';
import orderInvoiceJson from '@db/order-invoice.json';
import orderStatusJson from '@db/order-statuses.json';
import ordersJson from '@db/orders.json';
import paymentGatewayJson from '@db/payment-gateway.json';
import paymentIntentJson from '@db/payment-intent.json';
import productsJson from '@db/products.json';
import setting from '@db/settings.json';
import shopsJson from '@db/shops.json';
import { Injectable } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import Fuse from 'fuse.js';
import { AuthService } from 'src/auth/auth.service';
import { paginate } from 'src/common/pagination/paginate';
import { PaymentIntent } from 'src/payment-intent/entries/payment-intent.entity';
import { PaymentGateWay } from 'src/payment-method/entities/payment-gateway.entity';
import { PaypalPaymentService } from 'src/payment/paypal-payment.service';
import { StripePaymentService } from 'src/payment/stripe-payment.service';
import {
  OrderProductPivot,
  Product,
} from 'src/products/entities/product.entity';
import { Setting } from 'src/settings/entities/setting.entity';
import { Shop } from 'src/shops/entities/shop.entity';
import { User } from 'src/users/entities/user.entity';
import {
  CreateOrderStatusDto,
  UpdateOrderStatusDto,
} from './dto/create-order-status.dto';
import {
  ConnectProductOrderPivot,
  CreateOrderDto,
} from './dto/create-order.dto';
import { GetOrderFilesDto } from './dto/get-downloads.dto';
import {
  GetOrderStatusesDto,
  OrderStatusPaginator,
} from './dto/get-order-statuses.dto';
import { GetOrdersDto, OrderPaginator } from './dto/get-orders.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import {
  CheckoutVerificationDto,
  VerifiedCheckoutData,
} from './dto/verify-checkout.dto';
import { OrderStatus } from './entities/order-status.entity';
import {
  Order,
  OrderFiles,
  OrderStatusType,
  PaymentGatewayType,
  PaymentStatusType,
} from './entities/order.entity';

const orders = plainToClass(Order, ordersJson);
const paymentIntents = plainToClass(PaymentIntent, paymentIntentJson);
const paymentGateways = plainToClass(PaymentGateWay, paymentGatewayJson);
const orderStatus = plainToClass(OrderStatus, orderStatusJson);
const catalog = plainToClass(Product, productsJson);
const shops = plainToClass(Shop, shopsJson);

const options = {
  keys: ['name'],
  threshold: 0.3,
};
const fuse = new Fuse(orderStatus, options);

const orderFiles = plainToClass(OrderFiles, orderFilesJson);
const settings = plainToClass(Setting, setting);

@Injectable()
export class OrdersService {
  private orders: Order[] = orders;
  private orderStatus: OrderStatus[] = orderStatus;
  private orderFiles: OrderFiles[] = orderFiles;
  private setting: Setting = { ...settings };

  constructor(
    private readonly authService: AuthService,
    private readonly stripeService: StripePaymentService,
    private readonly paypalService: PaypalPaymentService,
  ) {}

  async create(createOrderInput: CreateOrderDto, userId?: number): Promise<Order> {
    const input = createOrderInput ?? ({} as CreateOrderDto);
    const payment_gateway_type = input.payment_gateway
      ? input.payment_gateway
      : PaymentGatewayType.CASH_ON_DELIVERY;

    const products = (input.products ?? []).map((line) =>
      this.buildOrderProduct(line),
    );
    const amount = products.reduce(
      (sum, product) => sum + Number(product.pivot?.subtotal ?? 0),
      0,
    );
    const delivery_fee = Number(input.delivery_fee ?? 0);
    const sales_tax = Number(input.sales_tax ?? 0);
    const total = Number(input.total ?? amount + delivery_fee + sales_tax);

    // set the order type and payment type
    let order_status: OrderStatusType;
    let payment_status: PaymentStatusType;
    switch (payment_gateway_type) {
      case PaymentGatewayType.CASH_ON_DELIVERY:
        order_status = OrderStatusType.PROCESSING;
        payment_status = PaymentStatusType.CASH_ON_DELIVERY;
        break;
      case PaymentGatewayType.CASH:
        order_status = OrderStatusType.PROCESSING;
        payment_status = PaymentStatusType.CASH;
        break;
      case PaymentGatewayType.FULL_WALLET_PAYMENT:
        order_status = OrderStatusType.COMPLETED;
        payment_status = PaymentStatusType.WALLET;
        break;
      default:
        order_status = OrderStatusType.PENDING;
        payment_status = PaymentStatusType.PENDING;
        break;
    }

    const id = this.nextOrderId();
    const now = new Date();
    const shop = this.resolveShop(input.shop_id);
    const customer_name = input.customer_name ?? 'Guest';
    const customer_contact =
      input.customer_contact ?? input.shipping_address?.zip ?? '';

    const order: Order = plainToClass(Order, {
      id,
      tracking_number: `ALO${now.getFullYear()}${String(id).padStart(4, '0')}`,
      customer_id: input.customer_id ?? userId ?? 0,
      customer_name,
      customer_contact,
      customer: {
        id: input.customer_id ?? userId ?? 0,
        name: customer_name,
        email: customer_contact,
        email_verified: false,
        is_active: 1,
        shop_id: null,
      },
      amount,
      sales_tax,
      total,
      paid_total: input.paid_total ?? total,
      payment_gateway: payment_gateway_type,
      altered_payment_gateway: null,
      payment_intent: null,
      coupon_id: input.coupon_id ?? null,
      parent_id: null,
      shop_id: shop?.id ?? input.shop_id ?? null,
      shop,
      discount: Number(input.discount ?? 0),
      delivery_fee,
      delivery_time: input.delivery_time ?? 'Standard Delivery',
      logistics_provider: input.logistics_provider ?? null,
      products,
      shipping_address: input.shipping_address ?? null,
      billing_address: input.billing_address ?? input.shipping_address ?? null,
      language: input.language ?? 'en',
      translated_languages: ['en'],
      order_status,
      payment_status,
      children: [],
      status: null,
      note: '',
      created_at: now,
      updated_at: now,
    });

    // Stripe orders pay through a hosted Checkout session created on demand
    // (see createCheckoutSession), so no intent is built here. PayPal/Razorpay
    // still create an intent up-front; that path stays dormant until their
    // credentials are configured.
    if (
      [PaymentGatewayType.PAYPAL, PaymentGatewayType.RAZORPAY].includes(
        payment_gateway_type,
      )
    ) {
      try {
        order.payment_intent = await this.processPaymentIntent(
          order,
          this.setting,
          userId,
        );
      } catch (error) {
        console.log('Payment intent could not be created:', error);
      }
    }

    this.orders.unshift(order);
    return order;
  }

  /** Next sequential order id, derived from the existing fixtures. */
  private nextOrderId(): number {
    return (
      this.orders.reduce((max, order) => Math.max(max, Number(order.id) || 0), 0) +
      1
    );
  }

  /** Resolves the shop the order belongs to, defaulting to the storefront shop. */
  private resolveShop(shop_id?: number): Shop | null {
    if (shop_id) {
      const match = shops.find((shop) => shop.id === Number(shop_id));
      if (match) return match;
    }
    const slug = process.env.STORE_SHOP_SLUG ?? 'alorii-jewellery';
    return shops.find((shop) => shop.slug === slug) ?? shops[0] ?? null;
  }

  /**
   * Turns a cart line into an order product, enriching it with catalogue data
   * (name, slug, imagery) and attaching the purchased quantity/price pivot that
   * the admin order views read from.
   */
  private buildOrderProduct(line: ConnectProductOrderPivot): Product {
    const source = catalog.find(
      (product) => Number(product.id) === Number(line.product_id),
    );
    const order_quantity = Math.max(1, Number(line.order_quantity ?? 1));
    const unit_price = Number(
      line.unit_price ?? source?.sale_price ?? source?.price ?? 0,
    );
    const subtotal = Number(line.subtotal ?? unit_price * order_quantity);

    const product: Product = plainToClass(
      Product,
      source
        ? { ...source }
        : {
            id: Number(line.product_id) || 0,
            name: `Product #${line.product_id}`,
            price: unit_price,
          },
    );
    product.pivot = plainToClass(OrderProductPivot, {
      variation_option_id: line.variation_option_id,
      order_quantity,
      unit_price,
      subtotal,
    });
    return product;
  }

  async getOrders({
    limit,
    page,
    customer_id,
    tracking_number,
    search,
    shop_id,
  }: GetOrdersDto): Promise<OrderPaginator> {
    if (!page) page = 1;
    if (!limit) limit = 15;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    let data: Order[] = this.orders;

    if (shop_id && shop_id !== 'undefined') {
      data = this.orders?.filter((p) => p?.shop?.id === Number(shop_id));
    }
    const results = data.slice(startIndex, endIndex);
    const url = `/orders?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  async getOrderByIdOrTrackingNumber(id: number): Promise<Order> {
    try {
      return (
        this.orders.find(
          (o: Order) =>
            o.id === Number(id) || o.tracking_number === id.toString(),
        ) ?? this.orders[0]
      );
    } catch (error) {
      console.log(error);
    }
  }

  getOrderStatuses({
    limit,
    page,
    search,
    orderBy,
  }: GetOrderStatusesDto): OrderStatusPaginator {
    if (!page) page = 1;
    if (!limit) limit = 30;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: OrderStatus[] = this.orderStatus;

    if (search) {
      const parseSearchParams = search.split(';');
      const searchText: any = [];
      for (const searchParam of parseSearchParams) {
        const [key, value] = searchParam.split(':');
        // TODO: Temp Solution
        if (key !== 'slug') {
          searchText.push({
            [key]: value,
          });
        }
      }

      data = fuse
        .search({
          $and: searchText,
        })
        ?.map(({ item }) => item);
    }

    const results = data.slice(startIndex, endIndex);
    const url = `/order-status?search=${search}&limit=${limit}`;

    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  getOrderStatus(param: string, language: string) {
    return this.orderStatus.find((p) => p.slug === param);
  }

  update(id: number, updateOrderInput: UpdateOrderDto) {
    return this.orders[0];
  }

  remove(id: number) {
    return `This action removes a #${id} order`;
  }

  verifyCheckout(input: CheckoutVerificationDto): VerifiedCheckoutData {
    return {
      total_tax: 0,
      shipping_charge: 0,
      unavailable_products: [],
      wallet_currency: 0,
      wallet_amount: 0,
    };
  }

  createOrderStatus(createOrderStatusInput: CreateOrderStatusDto) {
    return this.orderStatus[0];
  }

  updateOrderStatus(updateOrderStatusInput: UpdateOrderStatusDto) {
    return this.orderStatus[0];
  }

  async getOrderFileItems({ page, limit }: GetOrderFilesDto) {
    if (!page) page = 1;
    if (!limit) limit = 30;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    const results = orderFiles.slice(startIndex, endIndex);

    const url = `/downloads?&limit=${limit}`;
    return {
      data: results,
      ...paginate(orderFiles.length, page, limit, results.length, url),
    };
  }

  async getDigitalFileDownloadUrl(digitalFileId: number) {
    const item: OrderFiles = this.orderFiles.find(
      (singleItem) => singleItem.digital_file_id === digitalFileId,
    );

    return item.file.url;
  }

  async exportOrder(shop_id: string) {
    return exportOrderJson.url;
  }

  async downloadInvoiceUrl(shop_id: string) {
    return orderInvoiceJson[0].url;
  }

  /**
   * Creates a Stripe Checkout session for an existing order. Returns the hosted
   * URL the browser should redirect to. Only used when payment_gateway is STRIPE.
   */
  async createCheckoutSession(input: {
    order_id: number;
    currency?: string;
    success_url: string;
    cancel_url: string;
  }): Promise<{ url: string; session_id: string }> {
    const order = this.orders.find(
      (o) => Number(o.id) === Number(input.order_id),
    );
    if (!order) throw new Error(`Order #${input.order_id} not found`);

    const amount = Math.round(Number(order.total ?? order.paid_total) * 100);
    const currency = (input.currency ?? process.env.DEFAULT_CURRENCY ?? 'GBP')
      .toLowerCase()
      .replace(/[^a-z]/g, '');

    // The storefront already collected the buyer's email; handing it to Stripe
    // prefills the hosted page so the customer never retypes it.
    const email = (order.customer_contact ?? '').includes('@')
      ? order.customer_contact
      : undefined;

    const session = await this.stripeService.createCheckoutSession({
      mode: 'payment',
      ...(email ? { customer_email: email } : {}),
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency,
            unit_amount: amount,
            product_data: {
              name: `ALORII Order ${order.tracking_number}`,
              description: (order.products ?? [])
                .map((p) => `${p.name} × ${p.pivot?.order_quantity ?? 1}`)
                .join(', '),
            },
          },
        },
      ],
      metadata: {
        order_id: String(order.id),
        tracking_number: order.tracking_number,
      },
      success_url: input.success_url,
      cancel_url: input.cancel_url,
    });

    return { url: session.url, session_id: session.id };
  }

  /**
   * Verifies a Stripe Checkout session after the browser is redirected back. If
   * the session was paid, the matching order is marked as paid.
   */
  async verifyCheckoutPayment(
    session_id: string,
  ): Promise<{ paid: boolean; order: Order | null }> {
    const session =
      await this.stripeService.retrieveCheckoutSession(session_id);
    const orderId = session.metadata?.order_id
      ? Number(session.metadata.order_id)
      : null;
    const paid = session.payment_status === 'paid';

    if (!orderId) return { paid, order: null };
    const order = this.orders.find((o) => Number(o.id) === orderId) ?? null;
    if (!order) return { paid, order: null };

    if (paid) {
      order.order_status = OrderStatusType.PROCESSING;
      order.payment_status = PaymentStatusType.SUCCESS;
      order.payment_intent = {
        id: Number(Date.now()),
        order_id: order.id,
        tracking_number: order.tracking_number,
        payment_gateway: PaymentGatewayType.STRIPE.toLowerCase(),
        payment_intent_info: {
          client_secret: null,
          redirect_url: null,
          payment_id: String(session.payment_intent ?? session.id),
          is_redirect: false,
        },
      };
    }

    return { paid, order };
  }

  /**
   * helper methods from here
   */

  /**
   * this method will process children of Order Object
   * @param order
   * @returns Children[]
   */
  processChildrenOrder(order: Order) {
    return [...order.children].map((child) => {
      child.order_status = order.order_status;
      child.payment_status = order.payment_status;
      return child;
    });
  }

  /**
   * This action will return Payment Intent
   * @param order
   * @param setting
   * @param userId
   */
  async processPaymentIntent(
    order: Order,
    setting: Setting,
    userId?: number,
  ): Promise<PaymentIntent> {
    const paymentIntent = paymentIntents.find(
      (intent: PaymentIntent) =>
        intent.tracking_number === order.tracking_number &&
        intent.payment_gateway.toString().toLowerCase() ===
          setting.options.paymentGateway.toString().toLowerCase(),
    );
    if (paymentIntent) {
      return paymentIntent;
    }

    // Get user if userId is provided
    let user: User | null = null;
    if (userId) {
      try {
        user = await this.authService.me(userId);
      } catch (error) {
        console.log('Error getting user:', error);
      }
    }

    const {
      id: payment_id,
      client_secret = null,
      redirect_url = null,
      customer = null,
    } = await this.savePaymentIntent(order, order.payment_gateway, user);
    const is_redirect = redirect_url ? true : false;
    const paymentIntentInfo: PaymentIntent = {
      id: Number(Date.now()),
      order_id: order.id,
      tracking_number: order.tracking_number,
      payment_gateway: order.payment_gateway.toString().toLowerCase(),
      payment_intent_info: {
        client_secret,
        payment_id,
        redirect_url,
        is_redirect,
      },
    };

    /**
     * Commented below code will work for real database.
     * if you uncomment this for json will arise conflict.
     */

    // paymentIntents.push(paymentIntentInfo);
    // const paymentGateway: PaymentGateWay = {
    //   id: Number(Date.now()),
    //   user_id: this.authService.me().id,
    //   customer_id: customer,
    //   gateway_name: setting.options.paymentGateway,
    //   created_at: new Date(),
    //   updated_at: new Date(),
    // };
    // paymentGateways.push(paymentGateway);

    return paymentIntentInfo;
  }

  /**
   * Trailing method of ProcessPaymentIntent Method
   *
   * @param order
   * @param paymentGateway
   * @param user
   */
  async savePaymentIntent(order: Order, paymentGateway?: string, user?: User | null): Promise<any> {
    switch (order.payment_gateway) {
      case PaymentGatewayType.STRIPE:
        if (user) {
          const paymentIntentParam =
            await this.stripeService.makePaymentIntentParam(order, user);
          return await this.stripeService.createPaymentIntent(paymentIntentParam);
        } else {
          // Fallback for when user is not available
          return {
            id: 'fallback_payment_id',
            client_secret: 'fallback_client_secret',
            redirect_url: null,
            customer: null,
          };
        }
      case PaymentGatewayType.PAYPAL:
        return this.paypalService.createPaymentIntent(order);
      default:
        return {
          id: 'default_payment_id',
          client_secret: null,
          redirect_url: null,
          customer: null,
        };
    }
  }

  /**
   *  Route {order/payment} Submit Payment intent here
   * @param order
   */
  async stripePay(order: Order) {
    this.orders[0]['order_status'] = OrderStatusType.PROCESSING;
    this.orders[0]['payment_status'] = PaymentStatusType.SUCCESS;
    this.orders[0]['payment_intent'] = null;
  }

  async paypalPay(order: Order) {
    this.orders[0]['order_status'] = OrderStatusType.PROCESSING;
    this.orders[0]['payment_status'] = PaymentStatusType.SUCCESS;
    const { status } = await this.paypalService.verifyOrder(
      order.payment_intent.payment_intent_info.payment_id,
    );
    this.orders[0]['payment_intent'] = null;
    if (status === 'COMPLETED') {
      //console.log('payment Success');
    }
  }

  /**
   * This method will set order status and payment status
   * @param orderStatus
   * @param paymentStatus
   */
  changeOrderPaymentStatus(
    orderStatus: OrderStatusType,
    paymentStatus: PaymentStatusType,
  ) {
    this.orders[0]['order_status'] = orderStatus;
    this.orders[0]['payment_status'] = paymentStatus;
  }
}