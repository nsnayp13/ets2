import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {PartnerEntity} from "../entity/partner.entity";


@Entity({schema: 'partner', tableName: 'partner_map'})

export class PartnerMapEntity {

  @PrimaryKey()
  id!: number;

  @ManyToOne({entity: () => PartnerEntity, fieldName: 'partner_id_from',})
  from: PartnerEntity;

  @ManyToOne({entity: () => PartnerEntity, fieldName: 'partner_id_to',})
  to!: PartnerEntity;

  @Property({nullable: false})
  srok: number;

  @Property({columnType: 'float8', defaultRaw: '1', nullable: false})
  coef: number;

  @Property({nullable: true})
  airTimeframe?: number;

  @Property({columnType: 'int2', nullable: true})
  airPrice: number | null;

  @Property({default: true})
  active: boolean = true;

  @Property({default: false})
  airActive: boolean = false;
}
