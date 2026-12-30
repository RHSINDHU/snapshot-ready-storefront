import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import shopsJson from '@db/shops.json';
import {
  ShippingRate,
  ShippingRateAddressDto,
} from './dto/get-shipping-rates.dto';

const SHIPPO_BASE_URL = 'https://api.goshippo.com';

// The shop fixture stores the country as a display name ("United Kingdom"),
// while carriers expect an ISO 3166-1 alpha-2 code. Map the common cases and
// pass anything that already looks like a code straight through.
const COUNTRY_CODES: Record<string, string> = {
  'united kingdom': 'GB',
  'great britain': 'GB',
  uk: 'GB',
  'united states': 'US',
  'united states of america': 'US',
  usa: 'US',
  canada: 'CA',
  australia: 'AU',
  ireland: 'IE',
  france: 'FR',
  germany: 'DE',
  spain: 'ES',
  italy: 'IT',
  netherlands: 'NL',
};

function toCountryCode(value?: string): string {
  if (!value) return 'GB';
  const trimmed = value.trim();
  if (trimmed.length === 2) return trimmed.toUpperCase();
  return COUNTRY_CODES[trimmed.toLowerCase()] ?? trimmed.toUpperCase().slice(0, 2);
}

/**
 * Thin wrapper around Shippo's shipment/rate-quote API. Quotes live delivery
 * options from the ALORII studio to a customer address. Returns null whenever
 * the token is missing or Shippo cannot quote, letting the caller fall back to
 * the local fixed-rate delivery options.
 */
@Injectable()
export class ShippoService {
  private readonly logger = new Logger(ShippoService.name);

  private token(): string | null {
    const token = process.env.SHIPPO_API_KEY ?? '';
    return token.trim() ? token.trim() : null;
  }

  isConfigured(): boolean {
    return this.token() !== null;
  }

  private originAddress() {
    const shops = shopsJson as any[];
    const slug = process.env.STORE_SHOP_SLUG ?? 'alorii-jewellery';
    const shop = shops.find((entry) => entry?.slug === slug) ?? shops[0];
    const address = shop?.address ?? {};
    const phone = String(shop?.settings?.contact ?? '').replace(/[^0-9]/g, '');

    return {
      name: shop?.name ?? 'ALORII',
      street1: address.street_address ?? 'ALORII Studio, 1 Mount Street',
      city: address.city ?? 'London',
      state: address.state ?? 'Greater London',
      zip: address.zip ?? 'W1K 3QB',
      country: toCountryCode(address.country),
      ...(phone ? { phone } : {}),
    };
  }

  private parcel(itemCount = 1) {
    // Jewellery is light; keep a sensible floor and cap so a large basket
    // still returns a quote.
    const weight = Math.min(5, Math.max(0.5, itemCount * 0.3));
    return {
      length: '10',
      width: '8',
      height: '4',
      distance_unit: 'in',
      weight: weight.toFixed(1),
      mass_unit: 'lb',
    };
  }

  async getRates(
    addressTo: ShippingRateAddressDto,
    itemCount = 1,
  ): Promise<ShippingRate[] | null> {
    const token = this.token();
    if (!token) {
      this.logger.warn('SHIPPO_API_KEY is not configured; using fallback rates.');
      return null;
    }

    try {
      const { data } = await axios.post(
        `${SHIPPO_BASE_URL}/shipments/`,
        {
          address_from: this.originAddress(),
          address_to: {
            name: 'ALORII customer',
            street1: addressTo?.street_address ?? '',
            city: addressTo?.city ?? '',
            state: addressTo?.state ?? '',
            zip: addressTo?.zip ?? '',
            country: toCountryCode(addressTo?.country),
          },
          parcels: [this.parcel(itemCount)],
          async: false,
        },
        {
          headers: {
            Authorization: `ShippoToken ${token}`,
            'Content-Type': 'application/json',
          },
          timeout: 15000,
        },
      );

      const rates = Array.isArray(data?.rates) ? data.rates : [];
      if (!rates.length) {
        this.logger.warn('Shippo returned no rates; using fallback rates.');
        return null;
      }

      return rates
        .map(
          (rate: any): ShippingRate => ({
            id: String(rate.object_id),
            provider: rate.provider ?? 'Carrier',
            service:
              rate.servicelevel?.name ??
              rate.servicelevel_token ??
              'Delivery',
            amount: Number(rate.amount),
            currency: rate.currency ?? 'GBP',
            estimated_days: rate.estimated_days ?? null,
            duration_terms: rate.duration_terms ?? null,
          }),
        )
        .filter((rate: ShippingRate) => Number.isFinite(rate.amount))
        .sort((a: ShippingRate, b: ShippingRate) => a.amount - b.amount);
    } catch (error) {
      const message = axios.isAxiosError(error)
        ? `${error.response?.status ?? ''} ${JSON.stringify(error.response?.data ?? error.message)}`
        : error instanceof Error
          ? error.message
          : String(error);
      this.logger.error(`Shippo rate request failed: ${message}`);
      return null;
    }
  }
}
