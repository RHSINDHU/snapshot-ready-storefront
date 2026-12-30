export class CreateCheckoutSessionDto {
  order_id: number;
  currency?: string;
  success_url: string;
  cancel_url: string;
}

export class VerifyCheckoutPaymentDto {
  session_id: string;
}

export class CheckoutSessionResponse {
  url: string;
  session_id: string;
}
