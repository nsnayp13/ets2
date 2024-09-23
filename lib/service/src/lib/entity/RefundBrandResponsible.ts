import { Entity, ManyToOne, OneToOne, PrimaryKey } from '@mikro-orm/core';
import { Brand } from './Brand';
import { User } from './User';

@Entity()
export class RefundBrandResponsible {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => User })
  user!: User;

  @OneToOne({ entity: () => Brand, nullable: true, unique: 'brand_id' })
  brand?: Brand;
}
