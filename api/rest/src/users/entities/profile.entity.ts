import { Attachment } from 'src/common/entities/attachment.entity';
import { CoreEntity } from 'src/common/entities/core.entity';
import { User } from './user.entity';
import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';

// export class Profile extends CoreEntity {
//   avatar?: Attachment;
//   bio?: string;
//   socials?: Social[];
//   contact?: string;
//   customer?: User;
// }

// export class Social {
//   type: string;
//   link: string;
// }


@Entity('profiles')
export class Profile extends CoreEntity {
  @Column({ type: 'json', nullable: true })
  avatar?: Attachment;

  @Column({ type: 'text', nullable: true })
  bio?: string;

  @Column({ type: 'json', nullable: true })
  socials?: Social[];

  @Column({ type: 'varchar', length: 20, nullable: true })
  contact?: string;

  @OneToOne(() => User, user => user.profile)
  customer?: User;
}

export class Social {
  type: string;
  link: string;
}