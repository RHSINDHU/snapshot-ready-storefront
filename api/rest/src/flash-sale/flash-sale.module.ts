import { Module } from '@nestjs/common';
import {
  ApproveFlashSaleRequestedProductsController,
  DisapproveFlashSaleRequestedProductsController,
  FlashSaleController,
  ProductsByFlashSaleController,
  RequestedProductsForFlashSaleController,
  VendorRequestsForFlashSaleController,
} from './flash-sale.controller';
import { FlashSaleService } from './flash-sale.service';

@Module({
  controllers: [
    FlashSaleController,
    ProductsByFlashSaleController,
    VendorRequestsForFlashSaleController,
    RequestedProductsForFlashSaleController,
    ApproveFlashSaleRequestedProductsController,
    DisapproveFlashSaleRequestedProductsController,
  ],
  providers: [FlashSaleService],
})
export class FlashSaleModule {}
