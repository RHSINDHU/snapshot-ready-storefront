import { Injectable } from '@nestjs/common';
import flashSaleJSON from '@db/flash-sale.json';
import ProductsByFlashSaleJSON from '@db/products-by-flash-sale.json';
import FlashSaleRequestsJSON from '@db/vendor-requests-for-flash-sale.json';
import productsJSON from '@db/products.json';
import { plainToClass } from 'class-transformer';
import Fuse from 'fuse.js';
import { paginate } from 'src/common/pagination/paginate';
import { FlashSale } from './entities/flash-sale.entity';
import { GetFlashSaleDto } from './dto/get-flash-sales.dto';
import { CreateFlashSaleDto } from './dto/create-flash-sale.dto';
import { UpdateFlashSaleDto } from './dto/update-flash-sale.dto';
import { Product } from 'src/products/entities/product.entity';

const flashSale = plainToClass(FlashSale, flashSaleJSON);
const options = {
  keys: ['title'],
  threshold: 0.3,
};
const fuse = new Fuse(flashSale, options);

const productsByFlashSale = plainToClass(Product, ProductsByFlashSaleJSON);
const productsByFlashSaleOptions = {
  keys: ['name'],
  threshold: 0.3,
};
const productsByFlashSaleFuse = new Fuse(
  productsByFlashSale,
  productsByFlashSaleOptions,
);

const flashSaleRequests: any[] = FlashSaleRequestsJSON as any;
const productCatalog = plainToClass(Product, productsJSON);

@Injectable()
export class FlashSaleService {
  private flashSale: FlashSale[] = flashSale;
  private productsByFlashSale: Product[] = productsByFlashSale;
  private flashSaleRequests: any[] = flashSaleRequests;
  private productCatalog: Product[] = productCatalog;

  create(createFlashSaleDto: CreateFlashSaleDto) {
    return this.flashSale[0];
  }

  findAllFlashSale({ search, limit, page }: GetFlashSaleDto) {
    if (!page) page = 1;
    if (!limit) limit = 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: FlashSale[] = this.flashSale;

    if (search) {
      const parseSearchParams = search.split(';');
      for (const searchParam of parseSearchParams) {
        const [key, value] = searchParam.split(':');
        data = fuse.search(value)?.map(({ item }) => item);
      }
    }

    const results = data.slice(startIndex, endIndex);
    const url = `/flash-sale?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  getFlashSale(param: string, language: string) {
    return this.flashSale.find((p) => p.slug === param);
  }

  update(id: number, updateFlashSaleDto: UpdateFlashSaleDto) {
    return this.flashSale[0];
  }

  remove(id: number) {
    return `This action removes a #${id} Flash Sale`;
  }

  findAllProductsByFlashSale({ search, limit, page }: GetFlashSaleDto) {
    if (!page) page = 1;
    if (!limit) limit = 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let productsByData: Product[] = this.productsByFlashSale;

    if (search) {
      const parseSearchParams = search.split(';');
      for (const searchParam of parseSearchParams) {
        const [key, value] = searchParam.split(':');
        productsByData = productsByFlashSaleFuse
          .search(value)
          ?.map(({ item }) => item);
      }
    }

    const results = productsByData.slice(startIndex, endIndex);
    const url = `/products-by-flash-sale?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(productsByData.length, page, limit, results.length, url),
    };
  }

  findAllFlashSaleRequests({ search, limit, page }: GetFlashSaleDto) {
    if (!page) page = 1;
    if (!limit) limit = 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: any[] = this.flashSaleRequests;

    const titleTerm = search?.includes('title:')
      ? search.split('title:')[1]?.split(';')[0]
      : search;
    if (titleTerm) {
      data = data.filter((request) =>
        request.title?.toLowerCase().includes(titleTerm.toLowerCase()),
      );
    }

    const results = data.slice(startIndex, endIndex);
    const url = `/vendor-requests-for-flash-sale?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  getFlashSaleRequest(param: string) {
    return this.flashSaleRequests.find(
      (request) => String(request.id) === String(param),
    );
  }

  createFlashSaleRequest(createFlashSaleRequestDto: any) {
    return this.flashSaleRequests[0];
  }

  updateFlashSaleRequest(id: number, updateFlashSaleRequestDto: any) {
    return this.flashSaleRequests[0];
  }

  removeFlashSaleRequest(id: number) {
    return `This action removes a #${id} flash sale request`;
  }

  findAllRequestedProductsForFlashSale({
    search,
    limit,
    page,
    vendor_request_id,
  }: any) {
    if (!page) page = 1;
    if (!limit) limit = 10;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;

    const request = this.flashSaleRequests.find(
      (item) => String(item.id) === String(vendor_request_id),
    );
    let data: Product[] = request
      ? this.productCatalog.filter((product) =>
          request.requested_product_ids?.includes(product.id),
        )
      : this.productCatalog;

    const nameTerm = search?.includes('name:')
      ? search.split('name:')[1]?.split(';')[0]
      : search;
    if (nameTerm) {
      data = data.filter((product) =>
        product.name?.toLowerCase().includes(nameTerm.toLowerCase()),
      );
    }

    const results = data.slice(startIndex, endIndex);
    const url = `/requested-products-for-flash-sale?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  approveFlashSaleRequestedProducts({ id }: { id: number | string }) {
    const request = this.flashSaleRequests.find(
      (item) => String(item.id) === String(id),
    );
    if (request) request.request_status = true;
    return { id, request_status: true };
  }

  disapproveFlashSaleRequestedProducts({ id }: { id: number | string }) {
    const request = this.flashSaleRequests.find(
      (item) => String(item.id) === String(id),
    );
    if (request) request.request_status = false;
    return { id, request_status: false };
  }
}
