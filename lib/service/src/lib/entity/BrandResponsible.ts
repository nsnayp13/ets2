import {Entity, ManyToOne, PrimaryKey} from '@mikro-orm/core';
import {Brand} from './Brand';
import {User} from './User';

@Entity({schema: 'prdt'})
export class BrandResponsible {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @ManyToOne({entity: () => Brand,})
  brandMain!: Brand;

  @ManyToOne({entity: () => User,})
  user!: User;
}
