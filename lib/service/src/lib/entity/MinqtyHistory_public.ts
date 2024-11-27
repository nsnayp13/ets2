import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {InformationSource} from './InformationSource';
import {Product} from './Product';
import {UserEntity} from './UserEntity';
import {Warehouse_Public as Warehouse} from './Warehouse_public';

@Entity({tableName: 'minqty_history'})
export class MinqtyHistoryPublic {
  [OptionalProps]?: 'dateChange';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

@ManyToOne({entity: () => Product,, index:
  'minqty_history_idx'
}

)
product!
:
Product;

@Property({nullable: true})
mq ? : number;

@Property({length: 6, defaultRaw: 'now()'})
dateChange!
:
Date;

@ManyToOne({entity: () => UserEntity, nullable: true})
user ? : UserEntity;

@ManyToOne({entity: () => Warehouse,})
warehouse!
:
Warehouse;

@ManyToOne({entity: () => InformationSource})
informationSource!
:
InformationSource;
}
