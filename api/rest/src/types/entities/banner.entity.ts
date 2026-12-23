import { Entity, Column, ManyToOne, JoinColumn, OneToOne } from 'typeorm';
import { CoreEntity } from 'src/common/entities/core.entity';
import { Type } from './type.entity';
import { Attachment } from 'src/common/entities/attachment.entity';

@Entity('banners')
export class Banner extends CoreEntity {
  @Column()
  title: string;

  @Column({ nullable: true })
  description?: string;

  @ManyToOne(() => Type, (type) => type.banners, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'type_id' })
  type: Type;

  @OneToOne(() => Attachment, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'image_id' })
  image?: Attachment;
}