import { Type } from 'class-transformer';
import { CreateDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export class CoreEntity {
  @PrimaryGeneratedColumn()
  id: number;
  
  @CreateDateColumn()
  @Type(() => Date)
  created_at: Date;
  
  @UpdateDateColumn()
  @Type(() => Date)
  updated_at: Date;
}
