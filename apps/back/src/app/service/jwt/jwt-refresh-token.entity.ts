import {Entity, PrimaryKey, Property, ManyToOne} from '@mikro-orm/core';
import {AccountEntity} from "../entity/account.entity";


@Entity({tableName: 'jwt-refresh-token'})
export class JwtRefreshTokenEntity {
  @PrimaryKey()
  id!: number;

  @Property()
  token!: string;

  @ManyToOne(() => AccountEntity)
  account!: AccountEntity;

}
