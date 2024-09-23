import { Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Company } from './Company';

@Entity({ schema: 'mngr' })
export class CompanyPlan {
  [OptionalProps]?: 'supervisor';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => Company, index: 'company_plan_idx' })
  company!: Company;

  @Index({ name: 'company_plan_idx1' })
  @Property({ columnType: 'date' })
  period!: string;

  @Property({ columnType: 'numeric', nullable: true })
  planRecommend?: string;

  @Property({ columnType: 'numeric', nullable: true })
  planApproved?: string;

  @Property({ default: false })
  supervisor: boolean = false;

  @Property({ columnType: 'numeric', nullable: true })
  fact?: string;
}
