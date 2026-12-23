import { Attachment } from 'src/common/entities/attachment.entity';

export class CreateBannerDto {
  title: string;
  description?: string;
  image?: Attachment;
  // image_id?: number;
}

export class TypeSettings {
  isHome: boolean;
  layoutType: string;
  productCard: string;
}

export class CreateTypeDto {
    name: string;
    slug: string;
    language: string;
    translated_languages?: string[];  
    icon?: string;
    image_id?: number;
    promotional_sliders?: number[]; // Array of attachment IDs
    settings?: TypeSettings;
    banners?: CreateBannerDto[];
    }
