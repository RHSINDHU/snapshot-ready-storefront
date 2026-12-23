import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCategoryDto } from './dto/create-category.dto';
import { GetCategoriesDto, QueryCategoriesOrderByColumn } from './dto/get-categories.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { Category } from './entities/category.entity';
import { paginate } from 'src/common/pagination/paginate';
import slugify from 'slugify';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) { }

  /** ------------------------- Create category ---------------------------*/
  async create(dto: CreateCategoryDto): Promise<Category> {

    if (!dto.slug || dto.slug.trim() === '') {
      let base = slugify(dto.name, { lower: true, strict: true });
      let slug = base;
      let count = 0;

      while (await this.categoryRepo.findOne({ where: { slug } })) {
        count++;
        slug = `${base}-${count}`;
      }

      dto.slug = slug;
    }
    if (!dto.translated_languages || dto.translated_languages.length === 0) {
      dto.translated_languages = ['en'];
    }

    // Map `type_id` and 'parent_id' to the relation
    const category = this.categoryRepo.create({
      ...dto,
      type: dto.type_id ? ({ id: dto.type_id } as any) : null, // Map `type_id` to `type`
      parent: dto.parent ? ({ id: dto.parent } as any) : null,
      image: dto.image ? ({ id: dto.image.id } as any) : null
    });

    // Save the category
    const savedCategory = await this.categoryRepo.save(category);

    // Reload the category with the `type` relation
    return await this.categoryRepo.findOne({
      where: { id: savedCategory.id },
      relations: ['type','parent','image'], // Explicitly load the `type` relation
    });
  }

  /**--------------------Get categories with pagination + search ---------------------*/
  async getCategories({ limit, page, search, parent,orderBy, sortedBy }: GetCategoriesDto) {
    if (!page) page = 1;

    const query = this.categoryRepo.createQueryBuilder('category')
      .leftJoinAndSelect('category.type', 'type')
      .leftJoinAndSelect('category.children', 'children')
      .leftJoinAndSelect('category.parent', 'parent')
      .leftJoinAndSelect('category.image', 'image') 
      .skip((page - 1) * limit)
      .take(limit);

    if (search) {
    const parseSearchParams = search.split(';');
    
    for (const searchParam of parseSearchParams) {
      if (searchParam.includes(':')) {
        const [key, value] = searchParam.split(':');
        
        if (key === 'name' && value) {
          // Search in category name
          query.andWhere('LOWER(category.name) LIKE :nameValue', { 
            nameValue: `%${value.toLowerCase()}%` 
          });
        } else if (key === 'type.slug' && value) {
          // Search in type slug
          query.andWhere('type.slug = :typeSlugValue', { 
            typeSlugValue: value 
          });
        } else if (key === 'slug' && value) {
          // Search in category slug
          query.andWhere('LOWER(category.slug) LIKE :slugValue', { 
            slugValue: `%${value.toLowerCase()}%` 
          });
        }
      } else {
        // Fallback for searches without key:value format
        query.andWhere(
          '(LOWER(category.name) LIKE :generalSearch OR LOWER(category.slug) LIKE :generalSearch)',
          { generalSearch: `%${searchParam.toLowerCase()}%` }
        );
      }
    }
  }

   // Handle sorting
   
   
   if (parent && parent !== 'null') {
     query.andWhere('category.parent_id = :parentId', { parentId: parent });
    }
    
    if (orderBy && sortedBy) {
      const columnMap = {
        [QueryCategoriesOrderByColumn.CREATED_AT]: 'category.created_at',
        [QueryCategoriesOrderByColumn.UPDATED_AT]: 'category.updated_at',
        [QueryCategoriesOrderByColumn.NAME]: 'category.name',
        [QueryCategoriesOrderByColumn.SLUG]: 'category.slug',
      };
  
      const column = columnMap[orderBy];
      if (column) {
        query.orderBy(column, sortedBy.toUpperCase() as 'ASC' | 'DESC');
      }
    } else {
      // Default sorting by created_at DESC
      query.orderBy('category.created_at', 'DESC');
    }

    const [results, total] = await query.getManyAndCount();

    const url = `/categories?search=${search}&limit=${limit}&parent=${parent}`;
    return {
      data: results,
      ...paginate(total, page, limit, results.length, url),
    };
  }

  /** Get category by ID or slug */
  async getCategory(param: string, language: string): Promise<Category> {
    return await this.categoryRepo.findOne({
      where: [
        { id: Number(param) || -1 },
        { slug: param },
      ],
      relations: ['type', 'children', 'parent', 'image'],
    });
  }

  /** Update */
  async update(id: number, dto: UpdateCategoryDto) {
    if (!dto.slug || dto.slug.trim() === '') {
      let base = slugify(dto.name, { lower: true, strict: true });
      let slug = base;
      let count = 0;

      while (await this.categoryRepo.findOne({ where: { slug } })) {
        count++;
        slug = `${base}-${count}`;
      }

      dto.slug = slug;
    }
    if (!dto.translated_languages || dto.translated_languages.length === 0) {
      dto.translated_languages = ['en'];
    }

    // Map `type_id` to the `type` relation
    const category = await this.categoryRepo.preload({
      id,
      ...dto,
      type: dto.type_id ? ({ id: dto.type_id } as any) : null, // Map `type_id` to `type`
      parent: dto.parent ? ({ id: dto.parent } as any) : null,
      image: dto.image ? ({ id: dto.image.id } as any) : null, // Map `image_id` to `image`
    });

    if (!category) {
      throw new Error(`Category with ID ${id} not found`);
    }

    // Save the updated category
    await this.categoryRepo.save(category);

    // Reload the category with the `type` relation
    return await this.categoryRepo.findOne({
      where: { id },
      relations: ['type','children','parent','image'], // Explicitly load the `type` relation
    });
  }

  /** Delete */
  async remove(id: number) {
    await this.categoryRepo.delete(id);
    return `Category #${id} removed`;
  }
}