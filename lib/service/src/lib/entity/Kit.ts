import {Collection, Entity, ManyToOne, OptionalProps, Property, Ref} from '@mikro-orm/core';
import {KitMain} from './KitMain';
import {Product} from './Product';

@Entity({schema: 'prdt'})
export class Kit {
  [OptionalProps]?: 'dc' | 'qnt';

  @ManyToOne({
    entity: () => KitMain,
    fieldName: 'kit_id',
    primary: true,
    index: 'kit_idx1',
    ref: true,
  })
  kitMain!: Ref<KitMain>;

  @ManyToOne({
    entity: () => Product,
    primary: true,
    index: 'kit_idx',
    ref: true,
  })
  part!: Ref<Product>;

  @Property({columnType: 'int2', default: 1})
  qnt: number = 1;

  @Property({length: 6, defaultRaw: 'now()'})
  dc!: Date;
}
