import { Entity, Index, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { BrandOemRule } from './BrandOemRule';

@Entity({ schema: 'prdt' })
export class BrandOemRuleExclude {
  @ManyToOne({ entity: () => BrandOemRule, primary: true })
  brandOemRule!: BrandOemRule;

  @Index({ name: 'brand_oem_rule_exclude_idx' })
  @PrimaryKey({ length: 50 })
  oem!: string;
}
