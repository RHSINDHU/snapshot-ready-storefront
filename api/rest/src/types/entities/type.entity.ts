import { Attachment } from 'src/common/entities/attachment.entity';
import { CoreEntity } from 'src/common/entities/core.entity';
import { Column, Entity, JoinColumn, OneToMany, OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Category } from 'src/categories/entities/category.entity';
import { Banner } from './banner.entity';
import { TypeSettings } from '../dto/create-type.dto';

// export class Type extends CoreEntity {
  // name: string;
  // slug: string;
  // image: Attachment;
  // icon: string;
  // banners?: Banner[];
  // promotional_sliders?: Attachment[];
  // settings?: TypeSettings;
  // language: string;
  // translated_languages: string[];
@Entity('types')
export class Type extends CoreEntity {

 @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  slug: string;

  @Column({ nullable: true })
  icon: string;
 
  @Column({ default: 'en' })
  language: string;

 // MySQL 8 only allows expression defaults on JSON columns, hence the parentheses.
 @Column('json', { nullable: true, default: () => "('[\"en\"]')" })
  translated_languages: string[];

  // Single image for the type
  @OneToOne(() => Attachment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'image_id' })
  image?: Attachment;

  // Promotional sliders as array of attachment IDs
  @Column('json', { nullable: true, default: () => "('[]')" })
  promotional_sliders: number[]; // Store attachment IDs

  // Settings as JSON object
  @Column('json', { nullable: true, default: () => "('{}')" })
  settings: TypeSettings;



  /** 👇 Reverse relations */

  @OneToMany(() => Banner, (banner) => banner.type, { cascade: true })
  banners: Banner[];

  @OneToMany(() => Category, (category) => category.type)
  categories: Category[];

}

// export class Banner {
//   id: number;
//   title?: string;
//   description?: string;
//   image: Attachment;
// }


