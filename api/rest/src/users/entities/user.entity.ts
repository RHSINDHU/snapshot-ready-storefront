import { Address } from 'src/addresses/entities/address.entity';
import { CoreEntity } from 'src/common/entities/core.entity';
// import { Order } from 'src/orders/entities/order.entity';
// import { Shop } from 'src/shops/entities/shop.entity';
import { Profile } from './profile.entity';
import { Permission } from './permission.entity';
import { Column, Entity, OneToMany, OneToOne, JoinColumn, ManyToMany, JoinTable, BeforeInsert } from 'typeorm';
import { Exclude } from 'class-transformer';
import * as bcrypt from 'bcryptjs';

// export class User extends CoreEntity {
//   name: string;
//   email: string;
//   password?: string;
//   profile?: Profile;
//   shops?: Shop[];
//   managed_shop?: Shop;
//   is_active?: boolean = true;
//   address?: Address[];
//   permissions?: Permission[];
//   // orders?: Order[];
//   wallet?: any;
// }

// export class Permission extends CoreEntity {
//   name?: string;
//   guard_name?: string;
//   pivot?: any;
// }

@Entity('users')
export class User extends CoreEntity {
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;
  
  @Column({ type: 'varchar', length: 255 })
  @Exclude()
  password: string;

  @Column({ type: 'boolean', default: true })
  is_active: boolean;

  @Column({ type: 'boolean', default: false })
  email_verified: boolean;

  @Column({ type: 'datetime', nullable: true })
  email_verified_at: Date;

  @OneToOne(() => Profile, { cascade: true, eager: true })
  @JoinColumn()
  profile?: Profile;

  // @OneToMany(() => Shop, shop => shop.owner)
  // shops?: Shop[];

  // @OneToOne(() => Shop)
  // @JoinColumn()
  // managed_shop?: Shop;

  // @OneToMany(() => Address, address => address.customer)
  // address?: Address[];

 @ManyToMany(() => Permission, permission => permission.users, { eager: true, cascade: true })
  @JoinTable({
    name: 'user_permissions',
    joinColumn: { name: 'user_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' }
  })
  permissions?: Permission[];

  @Column({ type: 'json', nullable: true })
  wallet?: {
    total_points?: number;
    points_used?: number;
    available_points?: number;
  };


  @BeforeInsert()
  async hashPasswordBeforeInsert() {
    if (this.password) {
      this.password = await bcrypt.hash(this.password, 12);
    }
  }

  async validatePassword(password: string): Promise<boolean> {
    if (!this.password) return false;
    return bcrypt.compare(password, this.password);
  }
}

