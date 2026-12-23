import { PickType } from '@nestjs/swagger';
import { Category } from '../entities/category.entity';

export class CreateCategoryDto extends PickType(Category, [
  'name',
  'slug',
  'translated_languages',
  'details',
  'parent',
  'icon',
  'language',
]) {
  type_id?: number; 
  image?: {
    id?: number;
    original?: string;
    thumbnail?: string;
  } | null;
}
