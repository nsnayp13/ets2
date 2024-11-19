import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property, Ref, Unique} from '@mikro-orm/core';
import {UserEntity} from './UserEntity';

@Entity({schema: 'prdt'})
// @Index({ name: 'brand_idx', properties: ['markDeletion', 'treated'] })
export class Brand {
  [OptionalProps]?: 'dc' | 'directContract' | 'dm' | 'markDeletion' | 'treated';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({length: 6, defaultRaw: 'now()'})
  dc!: Date;

  @Property({length: 6, defaultRaw: 'now()'})
  dm!: Date;

  @Index({name: 'brand_idx3'})
  @Unique({name: 'brand_code_key'})
  @Property({length: 100})
  code!: string;

  @Property({length: 150})
  name!: string;

  @ManyToOne({
    entity: () => Brand,


    nullable: true,
    index: 'brand_main_id_indx',
    ref: true,
  })
  main?: Ref<Brand>;

  @Index({name: 'brand_idx_code_1c'})
  @Property({fieldName: 'code_1c', length: 8, nullable: true})
  code1c?: string;

  @Property({length: 100, nullable: true})
  shortName?: string;

  @Property({default: false})
  directContract: boolean = false;

  @Property({default: false})
  treated: boolean = false;

  @Property({default: false})
  markDeletion: boolean = false;

  @ManyToOne({
    entity: () => UserEntity,


    nullable: true,
    index: 'brand_idx2',
    ref: true,
  })
  user?: Ref<UserEntity>;
}
