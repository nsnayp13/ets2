import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Product} from './Product';
import {SccType} from './SccType';
import {UserEntity} from './UserEntity';

@Entity({schema: 'prdt'})
export class SccHistory {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'scc_history_idx'
}

)
product!
:
Product;

@Index({name: 'scc_history_idx1'})
@Property({columnType: 'bpchar', length: 8})
warehouseCode!
:
unknown;

@ManyToOne({entity: () => SccType,, nullable:
true
})
sccType ? : SccType;

@Property({length: 6, defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => UserEntity,, nullable:
true
})
user ? : UserEntity;

@Property({columnType: 'text', nullable: true})
comment ? : string;

@Property({columnType: 'int2', nullable: true})
warehouseId ? : number;
}
