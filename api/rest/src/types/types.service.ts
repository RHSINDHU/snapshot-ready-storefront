import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, Not } from 'typeorm';
import { Type } from './entities/type.entity';
import { Banner } from './entities/banner.entity';
import { Attachment } from 'src/common/entities/attachment.entity';
import { CreateTypeDto } from './dto/create-type.dto';
import { UpdateTypeDto } from './dto/update-type.dto';
import { GetTypesDto } from './dto/get-types.dto';
import slugify from 'slugify';
import { UploadsService } from 'src/uploads/uploads.service';

@Injectable()
export class TypesService implements OnModuleInit {
  constructor(
    @InjectRepository(Type)
    private readonly typeRepo: Repository<Type>,
    @InjectRepository(Banner)
    private readonly bannerRepo: Repository<Banner>,
    @InjectRepository(Attachment)
    private readonly attachmentRepo: Repository<Attachment>,
    private readonly uploadsService: UploadsService, // Inject UploadsService
  ) { }

  async onModuleInit() {
    const count = await this.typeRepo.count();
    if (count === 0) {
      const logger = new Logger(TypesService.name);
      const defaultType = this.typeRepo.create({
        name: 'Jewellery',
        slug: 'jewellery',
        icon: 'Jewellery',
        language: 'en',
        translated_languages: ['en'] as any,
        promotional_sliders: [],
        settings: {
          isHome: true,
          layoutType: 'classic',
          productCard: 'radon',
        },
      } as any);
      await this.typeRepo.save(defaultType);
      logger.log('Seeded default Type: jewellery');
    }
  }

  async create(createTypeDto: CreateTypeDto): Promise<Type> {
    // Auto-generate slug if not provided
    if (!createTypeDto.slug || createTypeDto.slug.trim() === '') {
      let base = slugify(createTypeDto.name, { lower: true, strict: true });
      let slug = base;
      let count = 0;

      while (await this.typeRepo.findOne({ where: { slug } })) {
        count++;
        slug = `${base}-${count}`;
      }
      createTypeDto.slug = slug;
    }

    // Set default language
    if (!createTypeDto.translated_languages || createTypeDto.translated_languages.length === 0) {
      createTypeDto.translated_languages = ['en'];
    }

    // Create the type first (without banners)
    const typeData = {
      name: createTypeDto.name,
      slug: createTypeDto.slug,
      icon: createTypeDto.icon,
      language: createTypeDto.language,
      translated_languages: createTypeDto.translated_languages,
      promotional_sliders: createTypeDto.promotional_sliders,
      settings: createTypeDto.settings,
      image: createTypeDto.image_id ? ({ id: createTypeDto.image_id } as any) : null,
    };

    const type = this.typeRepo.create(typeData);
    const savedType = await this.typeRepo.save(type);

    // Create banners if provided
    if (createTypeDto.banners && createTypeDto.banners.length > 0) {
      await this.createBannersForType(savedType.id, createTypeDto.banners);
    }

    return this.getTypeWithRelations(savedType.id);
  }

  async getTypes({ search, orderBy, sortedBy, language }: GetTypesDto): Promise<Type[]> {
    const query = this.typeRepo.createQueryBuilder('type')
      .leftJoinAndSelect('type.categories', 'categories')
      .leftJoinAndSelect('type.banners', 'banners')
      .leftJoinAndSelect('banners.image', 'bannerImage')
      .leftJoinAndSelect('type.image', 'typeImage');

    // Search logic (key:value or general)
    if (search) {
      const parseSearchParams = search.split(';');
      for (const searchParam of parseSearchParams) {
        if (searchParam.includes(':')) {
          const [key, value] = searchParam.split(':');
          if (key === 'name' && value) {
            query.andWhere('LOWER(type.name) LIKE :nameValue', { nameValue: `%${value.toLowerCase()}%` });
          } else if (key === 'slug' && value) {
            query.andWhere('LOWER(type.slug) LIKE :slugValue', { slugValue: `%${value.toLowerCase()}%` });
          } else if (key === 'language' && value) {
            query.andWhere('type.language = :langValue', { langValue: value });
          }
        } else {
          query.andWhere(
            '(LOWER(type.name) LIKE :generalSearch OR LOWER(type.slug) LIKE :generalSearch)',
            { generalSearch: `%${searchParam.toLowerCase()}%` }
          );
        }
      }
    }

    // Filter by language if provided
    if (language) {
      query.andWhere('type.language = :language', { language });
    }

    // Sorting logic
    const columnMap = {
      created_at: 'type.created_at',
      updated_at: 'type.updated_at',
      name: 'type.name',
      slug: 'type.slug',
    };
    if (orderBy && sortedBy && typeof orderBy === 'string') {
      const orderByStr = String(orderBy);
      const column = columnMap[orderByStr.toLowerCase()];
      if (column) {
        query.orderBy(column, String(sortedBy).toUpperCase() as 'ASC' | 'DESC');
      }
    } else {
      query.orderBy('type.created_at', 'DESC');
    }

    // Get types
    const types = await query.getMany();

    // Format response: load promotional sliders as attachments
    for (const type of types) {
      if (type.banners && type.banners.length > 0) {
        type.banners = type.banners.map(banner => ({
          ...banner,
          type_id: type.id,
        }));
      }
      if (type.promotional_sliders && type.promotional_sliders.length > 0) {
        const sliderImages = await this.attachmentRepo.findByIds(type.promotional_sliders);
        type.promotional_sliders = sliderImages as any;
      }
    }

    return types;
  }

  async getTypeBySlug(slug: string): Promise<Type> {
    const type = await this.typeRepo.findOne({
      where: { slug },
      relations: ['categories', 'banners', 'banners.image', 'image'],
      order: {
        banners: {
          created_at: 'ASC',
        },
      },
    });

    if (!type) {
      return null;
    }

    // Format banners to include type_id
    if (type.banners && type.banners.length > 0) {
      type.banners = type.banners.map(banner => ({
        ...banner,
        type_id: type.id,
      }));
    }

    // Load promotional sliders
    if (type.promotional_sliders && type.promotional_sliders.length > 0) {
      const sliderImages = await this.attachmentRepo.findByIds(type.promotional_sliders);
      type.promotional_sliders = sliderImages as any;
    }

    return type;
  }

  async update(id: number, dto: UpdateTypeDto): Promise<Type> {
    // Auto-generate slug if not provided
    if (!dto.slug || dto.slug.trim() === '') {
      let base = slugify(dto.name, { lower: true, strict: true });
      let slug = base;
      let count = 0;

      while (await this.typeRepo.findOne({ where: { slug, id: Not(id) } })) {
        count++;
        slug = `${base}-${count}`;
      }
      dto.slug = slug;
    }

    // Set default language
    if (!dto.translated_languages || dto.translated_languages.length === 0) {
      dto.translated_languages = ['en'];
    }

    // Extract banners from dto to handle separately
    const { banners, image_id, ...updateData } = dto;

    // Prepare update data
    const updatePayload: any = { ...updateData };
    if (image_id !== undefined) {
      updatePayload.image = image_id ? { id: image_id } : null;
    }

    // Update the type (excluding banners relation)
    await this.typeRepo.update(id, updatePayload);

    // Update banners if provided
    if (banners !== undefined) {
      // Get existing banners with their images before deletion
      const existingBanners = await this.bannerRepo.find({
        where: { type: { id } },
        relations: ['image'],
      });

      // Get existing attachment IDs
      const existingAttachmentIds = existingBanners
        .filter(banner => banner.image)
        .map(banner => banner.image.id);

      // Get new attachment IDs from the incoming banners
      const newAttachmentIds = banners
        .filter(banner => banner.image && banner.image.id)
        .map(banner => banner.image.id);

      // Find attachments to delete (existing but not in new list)
      const attachmentIdsToDelete = existingAttachmentIds.filter(
        existingId => !newAttachmentIds.includes(existingId)
      );

      // Remove existing banners first
      await this.bannerRepo.delete({ type: { id } });

      // Create new banners
      if (banners.length > 0) {
        await this.createBannersForType(id, banners);
      }

      // Now delete only the attachments that are no longer being used
      for (const attachmentId of attachmentIdsToDelete) {
        try {
          await this.uploadsService.remove(attachmentId);
        } catch (error) {
          console.error(`Failed to delete attachment ${attachmentId}:`, error);
        }
      }
    }

    return this.getTypeWithRelations(id);
  }

  private async getTypeWithRelations(id: number): Promise<Type> {
    const type = await this.typeRepo.findOne({
      where: { id },
      relations: ['categories', 'banners', 'banners.image', 'image'],
      order: {
        banners: {
          created_at: 'ASC',
        },
      },
    });

    if (!type) {
      return null;
    }

    // Format banners to include type_id
    if (type.banners && type.banners.length > 0) {
      type.banners = type.banners.map(banner => ({
        ...banner,
        type_id: type.id,
      }));
    }

    // Load promotional sliders
    if (type.promotional_sliders && type.promotional_sliders.length > 0) {
      const sliderImages = await this.attachmentRepo.findByIds(type.promotional_sliders);
      type.promotional_sliders = sliderImages as any;
    }

    return type;
  }

  private async createBannersForType(typeId: number, banners: any[]): Promise<void> {
    for (const bannerDto of banners) {
      // Only create banner if it has required fields
      if (bannerDto.title && bannerDto.title.trim() !== '') {
        const bannerData: any = {
          title: bannerDto.title.trim(),
          description: bannerDto.description || '',
          type: { id: typeId },
        };

        // Extract image_id from the image object that frontend sends
        if (bannerDto.image && bannerDto.image.id) {
          bannerData.image = { id: bannerDto.image.id };
        }
        // Fallback: if frontend still sends image_id directly
        else if (bannerDto.image_id) {
          bannerData.image = { id: bannerDto.image_id };
        }

        const banner = this.bannerRepo.create(bannerData);
        await this.bannerRepo.save(banner);
      }
    }
  }

  async remove(id: number): Promise<string> {
    await this.typeRepo.delete(id);
    return `Type #${id} removed`;
  }
}