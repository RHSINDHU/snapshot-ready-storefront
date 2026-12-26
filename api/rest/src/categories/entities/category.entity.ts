import { Attachment } from 'src/common/entities/attachment.entity';
import { CoreEntity } from 'src/common/entities/core.entity';
import { Product } from 'src/products/entities/product.entity';
import { Type } from 'src/types/entities/type.entity';
import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne } from 'typeorm';


// export class Category extends CoreEntity {
  // name: string;
  // slug: string;
  // parent?: Category;
  // children?: Category[];
  // details?: string;
  // image?: Attachment;
  // icon?: string;
  // type?: Type;
  // products?: Product[];
  // language: string;
  // translated_languages: string[];

@Entity('categories')
export class Category extends CoreEntity {

    @Column()
    name: string;

    @Column({ unique: true, nullable: false })
    slug: string;

    @Column({ nullable: true })
    details?: string;

    @Column({ nullable: true })
    icon?: string;

    @Column({ default: 'en' })
    language: string;

    

  // MySQL 8 only allows expression defaults on JSON columns, hence the parentheses.
  @Column('json', { nullable: true, default: () => "('[\"en\"]')" })
  translated_languages: string[];

    /** 🔹 Relations **/

  // Self-referencing Parent → Child
@ManyToOne(() => Category, (category) => category.children, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'parent_id' })
  parent?: Category;

  @OneToMany(() => Category, (category) => category.parent)
  children?: Category[];

 
  
@ManyToOne(() => Type, (type) => type.categories, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'type_id' })
  type: Type;

  // // Category can have many Products
  // @ManyToMany(() => Product, (product) => product.categories)
  // products?: Product[];

  // Optional image (relation to attachments table)
  @OneToOne(() => Attachment, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'image_id' })
  image?: Attachment;



  
}
