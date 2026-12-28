import { DataSource } from 'typeorm';
import { Type } from 'src/types/entities/type.entity';
import { Category } from 'src/categories/entities/category.entity';

const JEWELLERY_CATEGORIES = [
  { name: 'Earrings', slug: 'earrings' },
  { name: 'Necklaces', slug: 'necklaces' },
  { name: 'Rings', slug: 'rings' },
  { name: 'Bracelets', slug: 'bracelets' },
];

/**
 * Seeds the DB-backed catalogue taxonomy (types + categories) so the admin
 * "Groups" and "Categories" menus reflect the single ALORII Jewellery shop
 * instead of the empty default state.
 */
export async function seedAloriiCatalog(dataSource: DataSource) {
  const typeRepo = dataSource.getRepository(Type);
  const categoryRepo = dataSource.getRepository(Category);

  let jewelleryType = await typeRepo.findOne({ where: { slug: 'jewellery' } });
  if (!jewelleryType) {
    const saved: Type[] = await typeRepo.save([
      {
        name: 'Jewellery',
        slug: 'jewellery',
        icon: 'Jewellery',
        language: 'en',
        translated_languages: ['en'],
        promotional_sliders: [],
        settings: {
          isHome: true,
          layoutType: 'classic',
          productCard: 'radon',
        },
      } as any,
    ] as Type[]);
    jewelleryType = saved[0];
    console.log('✅ Seeded Jewellery type');
  }

  const categoryCount = await categoryRepo.count();
  if (categoryCount === 0) {
    for (const category of JEWELLERY_CATEGORIES) {
      await categoryRepo.save(
        categoryRepo.create({
          name: category.name,
          slug: category.slug,
          icon: 'Jewellery',
          language: 'en',
          translated_languages: ['en'] as any,
          type: { id: jewelleryType.id } as any,
        } as any),
      );
    }
    console.log(`✅ Seeded ${JEWELLERY_CATEGORIES.length} jewellery categories`);
  }
}
