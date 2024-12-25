import {Collection, Entity, OneToMany, PrimaryKey, Property} from '@mikro-orm/core';
import {RealizationProductEntity} from "../testEntity/realization-product.entity";
import {CallEntity} from "../testEntity/call.entity";

@Entity({schema: 'mngr', tableName: 'user'})

export class UserEntity {
  @PrimaryKey()
  id!: number;

  @Property({length: 30, nullable: true})
  name?: string | null;

  @Property({length: 30, nullable: true})
  secondName?: string | null;

  @Property({length: 30, nullable: true})
  lastName?: string | null;

  @Property({default: true})
  active?: boolean = true;

  @OneToMany(() => CallEntity, (product) => product.user)
  calls = new Collection<CallEntity>(this);
}
