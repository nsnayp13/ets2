import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Partner} from './Partner';
import {Realization} from './Realization';

@Entity({schema: 'ordr'})
@Unique({name: 'realization_adjustment_idx', properties: ['Recordertref', 'Recorderrref']})
export class RealizationAdjustment {
  [OptionalProps]?: 'invoiceReceived';

  @PrimaryKey()
  id!: number;

  @Property({fieldName: '_recordertref'})
  Recordertref!: Buffer;

  @Property({fieldName: '_recorderrref'})
  Recorderrref!: Buffer;

  @Index({name: 'realization_adjustment_idx1'})
  @Property({columnType: 'bpchar', length: 8})
  contractorCode!: unknown;

  @Index({name: 'realization_adjustment_idx3'})
  @Property({length: 6})
  period!: Date;

  @Property({columnType: 'numeric', nullable: true})
  docSum?: string;

@ManyToOne({entity: () => Partner,, index:
  'realization_adjustment_idx2'
}

)
partner!
:
Partner;

@Property({length: 250, nullable: true})
docName ? : string;

@ManyToOne({entity: () => Realization,})
realization!
:
Realization;

@ManyToOne({entity: () => RealizationAdjustment,, nullable:
true
})
realizationAdjustment ? : RealizationAdjustment;

@Property({default: false})
invoiceReceived
:
boolean = false;
}
