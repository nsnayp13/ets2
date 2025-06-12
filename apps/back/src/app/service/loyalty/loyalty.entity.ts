import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { CompanyEntity } from '../entity/company.entity';


@Entity({ schema: 'public', tableName: 'loyalty' })
export class LoyaltyEntity {
  @PrimaryKey()
  id!: number;

  @ManyToOne({ entity: () => CompanyEntity })
  company!: CompanyEntity;

  @Property()
  enabled!: boolean;
} 