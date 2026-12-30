import { Injectable } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import { CreateShippingDto } from './dto/create-shipping.dto';
import {
  GetShippingRatesDto,
  ShippingRate,
  ShippingRatesResponse,
} from './dto/get-shipping-rates.dto';
import { GetShippingsDto } from './dto/get-shippings.dto';
import { UpdateShippingDto } from './dto/update-shipping.dto';
import { Shipping } from './entities/shipping.entity';
import { ShippoService } from './shippo.service';
import shippingsJson from '@db/shippings.json';

const shippings = plainToClass(Shipping, shippingsJson);

@Injectable()
export class ShippingsService {
  private shippings: Shipping[] = shippings;

  constructor(private readonly shippoService: ShippoService) {}

  create(createShippingDto: CreateShippingDto) {
    return this.shippings[0];
  }

  getShippings({}: GetShippingsDto) {
    return this.shippings;
  }

  findOne(id: number) {
    return this.shippings.find((shipping) => shipping.id === Number(id));
  }

  update(id: number, updateShippingDto: UpdateShippingDto) {
    return this.shippings[0];
  }

  remove(id: number) {
    return `This action removes a #${id} shipping`;
  }

  /**
   * Quotes delivery options for a customer address. Prefers live carrier rates
   * from Shippo and falls back to the fixed rates defined in the store's
   * shipping classes when Shippo is unavailable.
   */
  async getRates({
    address_to,
    item_count,
  }: GetShippingRatesDto): Promise<ShippingRatesResponse> {
    const live = await this.shippoService.getRates(address_to, item_count ?? 1);
    if (live && live.length) {
      return { rates: live, source: 'shippo' };
    }
    return { rates: this.fallbackRates(), source: 'fallback' };
  }

  private fallbackRates(): ShippingRate[] {
    return this.shippings.map((shipping) => ({
      id: `local-${shipping.id}`,
      provider: 'ALORII',
      service: shipping.name,
      amount: Number(shipping.amount),
      currency: process.env.DEFAULT_CURRENCY ?? 'GBP',
      estimated_days: null,
      duration_terms: shipping.type,
    }));
  }
}
