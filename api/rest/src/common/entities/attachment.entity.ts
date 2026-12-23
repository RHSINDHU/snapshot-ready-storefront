import { CoreEntity } from 'src/common/entities/core.entity';
import { Column, Entity } from 'typeorm';

@Entity('attachments')
export class Attachment extends CoreEntity {
   @Column()
  original: string;

  @Column({ nullable: true })
  thumbnail?: string;

  @Column({ nullable: true })
  alt?: string;

  @Column({ nullable: true })
  mime_type?: string;

  @Column({ nullable: true })
  size?: number;

  @Column({ nullable: true })
  file_name?: string;
}

