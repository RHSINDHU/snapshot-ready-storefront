import { Module } from '@nestjs/common';
import { ShippingsService } from './shippings.service';
import { ShippingsController } from './shippings.controller';
import { ShippoService } from './shippo.service';

@Module({
  controllers: [ShippingsController],
  providers: [ShippingsService, ShippoService],
})
export class ShippingsModule {}
