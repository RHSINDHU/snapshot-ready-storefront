export class ShippingRateAddressDto {
  street_address: string;
  country: string;
  city: string;
  state?: string;
  zip?: string;
}

export class GetShippingRatesDto {
  address_to: ShippingRateAddressDto;
  subtotal?: number;
  item_count?: number;
}

export class ShippingRate {
  id: string;
  provider: string;
  service: string;
  amount: number;
  currency: string;
  estimated_days: number | null;
  duration_terms: string | null;
}

export class ShippingRatesResponse {
  rates: ShippingRate[];
  source: 'shippo' | 'fallback';
}
