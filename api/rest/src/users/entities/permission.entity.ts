import { CoreEntity } from 'src/common/entities/core.entity';
import { Entity, Column, ManyToMany } from 'typeorm';
import { User } from './user.entity';

@Entity('permissions')
export class Permission extends CoreEntity {

  @Column({ unique: true })
  name: string;

  @Column({ default: 'api' })
  guard_name: string;

  @ManyToMany(() => User, user => user.permissions)
  users?: User[];
}
