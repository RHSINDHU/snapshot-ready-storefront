import { Injectable, NotFoundException } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import * as fs from 'fs';
import * as path from 'path';
import { CreateProductDto } from './dto/create-product.dto';
import { GetProductsDto, ProductPaginator } from './dto/get-products.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product } from './entities/product.entity';
import { paginate } from 'src/common/pagination/paginate';
import productsJson from '@db/products.json';
import popularProductsJson from '@db/popular-products.json';
import bestSellingProductsJson from '@db/best-selling-products.json';
import typesJson from '@db/types.json';
import shopsJson from '@db/shops.json';
import Fuse from 'fuse.js';
import { GetPopularProductsDto } from './dto/get-popular-products.dto';
import { GetBestSellingProductsDto } from './dto/get-best-selling-products.dto';

const PRODUCTS_DB_PATH = path.resolve(
  process.cwd(),
  'src/db/alorii/products.json',
);

const products = plainToClass(Product, productsJson);
const popularProducts = plainToClass(Product, popularProductsJson);
const bestSellingProducts = plainToClass(Product, bestSellingProductsJson);

const options = {
  keys: [
    'name',
    'type.slug',
    'categories.slug',
    'status',
    'shop_id',
    'author.slug',
    'tags',
    'manufacturer.slug',
    'visibility',
  ],
  threshold: 0.3,
};
const fuse = new Fuse(products, options);

@Injectable()
export class ProductsService {
  private products: any = products;
  private popularProducts: any = popularProducts;
  private bestSellingProducts: any = bestSellingProducts;

  create(createProductDto: CreateProductDto) {
    const { type_id, categories, tags, shop_id, ...rest } = createProductDto as any;
    const id =
      this.products.reduce(
        (max: number, p: any) => Math.max(max, Number(p.id) || 0),
        0,
      ) + 1;
    const slug = this.slugify(`${rest.name ?? 'product'}-${id}`);
    const shop = this.findShop(shop_id) ?? this.products[0]?.shop;
    const product = {
      ...rest,
      id,
      slug,
      type: this.findType(type_id),
      type_id,
      categories: categories ?? [],
      tags: tags ?? [],
      variations: this.toArray(rest.variations),
      variation_options: this.normalizeVariationOptions(rest.variation_options),
      language: rest.language || 'en',
      translated_languages: rest.translated_languages || ['en'],
      product_type: rest.product_type || 'simple',
      shop,
      shop_id: shop?.id ?? shop_id,
      status: rest.status || 'publish',
      quantity: rest.quantity ?? 0,
      sold_quantity: rest.sold_quantity ?? 0,
      in_flash_sale: rest.in_flash_sale ?? 0,
      visibility: rest.visibility || 'visibility_public',
      ratings: rest.ratings ?? 0,
      in_wishlist: false,
    };
    this.products.unshift(product);
    this.persist();
    return product;
  }

  private slugify(value: string): string {
    return String(value)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private findType(typeId?: number) {
    const type = (typesJson as any[]).find(
      (item) => Number(item.id) === Number(typeId),
    );
    return type ?? null;
  }

  private findShop(shopId?: number) {
    const shop = (shopsJson as any[]).find(
      (item) => Number(item.id) === Number(shopId),
    );
    return shop ?? null;
  }

  private toArray(value: any): any[] {
    return Array.isArray(value) ? value : [];
  }

  private normalizeVariationOptions(value: any): any[] {
    if (Array.isArray(value)) return value;
    if (value && Array.isArray(value.upsert)) return value.upsert;
    return [];
  }

  private persist(): void {
    const target = fs.existsSync(PRODUCTS_DB_PATH)
      ? PRODUCTS_DB_PATH
      : path.resolve(__dirname, '../db/alorii/products.json');
    fs.writeFileSync(target, JSON.stringify(this.products, null, 2), 'utf-8');
  }

  getProducts({ limit, page, search }: GetProductsDto): ProductPaginator {
    if (!page) page = 1;
    if (!limit) limit = 30;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: Product[] = this.products;

    const parseSearchParams = search ? search.split(';') : [];
    const exactFilters: { [key: string]: any } = {};
    const fuzzyFilters: any[] = [];

    for (const searchParam of parseSearchParams) {
      const [key, value] = searchParam.split(':');

      if (key === 'shop_id') {
        exactFilters.shop_id = parseInt(value, 10);
      } else if (key !== 'slug') {
        fuzzyFilters.push({ [key]: value });
      }
    }
    if (exactFilters.shop_id) {
      data = data.filter((product) => product.shop.id === exactFilters.shop_id);
    }

    if (fuzzyFilters.length) {
      data = fuse
        .search({
          $and: fuzzyFilters,
        })
        ?.map(({ item }) => item);
    }

    const results = data.slice(startIndex, endIndex);
    const url = `/products?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  getProductBySlug(slug: string): Product {
    const product = this.products.find((p) => p.slug === slug);
    const related_products = this.products
      .filter((p) => p.type?.slug && p.type.slug === product?.type?.slug)
      .slice(0, 20);
    return {
      ...product,
      related_products,
    };
  }

  getPopularProducts({ limit, type_slug }: GetPopularProductsDto): Product[] {
    let data: any = this.popularProducts;
    if (type_slug) {
      data = fuse.search(type_slug)?.map(({ item }) => item);
    }
    return data?.slice(0, limit);
  }
  getBestSellingProducts({
    limit,
    type_slug,
  }: GetBestSellingProductsDto): Product[] {
    let data: any = this.bestSellingProducts;
    if (type_slug) {
      data = fuse.search(type_slug)?.map(({ item }) => item);
    }
    return data?.slice(0, limit);
  }

  getProductsStock({ limit, page, search }: GetProductsDto): ProductPaginator {
    if (!page) page = 1;
    if (!limit) limit = 30;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: Product[] = this.products.filter((item) => item.quantity <= 9);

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
    const url = `/products-stock?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  getDraftProducts({ limit, page, search }: GetProductsDto): ProductPaginator {
    if (!page) page = 1;
    if (!limit) limit = 30;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    let data: Product[] = this.products.filter(
      (item) => item.status === 'draft',
    );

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
    const url = `/draft-products?search=${search}&limit=${limit}`;
    return {
      data: results,
      ...paginate(data.length, page, limit, results.length, url),
    };
  }

  update(id: number, updateProductDto: UpdateProductDto) {
    const index = this.products.findIndex((p) => Number(p.id) === Number(id));
    if (index === -1) {
      throw new NotFoundException(`Product #${id} not found`);
    }
    const { type_id, categories, tags, shop_id, ...rest } = updateProductDto as any;
    const existing = this.products[index];
    const shop = shop_id ? this.findShop(shop_id) : null;
    const updated = {
      ...existing,
      ...rest,
      type: type_id ? this.findType(type_id) : existing.type,
      type_id: type_id ?? existing.type_id,
      categories: categories ?? existing.categories,
      tags: tags ?? existing.tags,
      ...(rest.variations !== undefined
        ? { variations: this.toArray(rest.variations) }
        : {}),
      ...(rest.variation_options !== undefined
        ? {
            variation_options: this.normalizeVariationOptions(
              rest.variation_options,
            ),
          }
        : {}),
      ...(shop ? { shop, shop_id: shop.id } : {}),
    };
    if (rest.name && rest.name !== existing.name) {
      updated.slug = this.slugify(`${rest.name}-${id}`);
    }
    this.products[index] = updated;
    this.persist();
    return updated;
  }

  remove(id: number) {
    const index = this.products.findIndex((p) => Number(p.id) === Number(id));
    if (index === -1) {
      throw new NotFoundException(`Product #${id} not found`);
    }
    const [removed] = this.products.splice(index, 1);
    this.persist();
    return removed;
  }
}
