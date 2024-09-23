import {Entity, Index, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Customer} from './Customer';

@Entity({schema: 'cstmr'})
export class Token {
  @PrimaryKey()
  id!: number;

  @Index({name: 'token_idx'})
  @Property()
  access!: string;

  @Property()
  secret!: string;

  @ManyToOne({
      entity: () => Customer, index:
        'token_idx1'
      ,
      ref: true
    }
  )
  customer!
    :
    Ref<Customer>;

  @Property()
  ip!
    :
    string;

  @Property({nullable: true, default: false})
  isApi ?: boolean = false;
}
