import {Entity, ManyToOne, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {Company} from './Company';

@Entity()
export class Loyalty {
  @ManyToOne({
      entity: () => Company, ref:
        true
    }
  )
  company!
    :
    Ref<Company>;

  @Property()
  enabled!
    :
    boolean;

  @PrimaryKey()
  id!
    :
    number;
}
