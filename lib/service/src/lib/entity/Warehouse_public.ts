import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Unique} from '@mikro-orm/core';
import {Partner} from './Partner';

@Entity({tableName: 'warehouse'})
export class Warehouse_Public {
  [OptionalProps]?: 'isMain' | 'isSales' | 'isTransit' | 'parent';

  @PrimaryKey({columnType: 'int2'})
  id!: number;

  @Unique({name: 'warehouse_code_1c_key'})
  @Property({fieldName: 'code_1c', length: 8, nullable: true})
  code1c?: string;

  @Property({length: 100})
  name!: string;

  @ManyToOne({entity: () => Partner,})
  department!: Partner;

  @Property({default: false})
  isTransit: boolean = false;

@ManyToOne({entity: () => Warehouse_Public,, defaultRaw:
  '27'
}

)
parent!
:
Warehouse_Public;

@Property({default: false})
isMain
:
boolean = false;

@Property({default: false})
isSales
:
boolean = false;

@Property({fieldName: 'idref_1c', columnType: 'uuid', nullable: true})
idref1c ? : string;
}
