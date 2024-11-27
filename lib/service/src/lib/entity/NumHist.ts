import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {UserEntity} from './UserEntity';

@Entity({schema: 'app'})
export class NumHist {
  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({length: 255, nullable: true})
  num?: string;

  @Property({length: 6, nullable: true})
  date?: Date;

@ManyToOne({entity: () => UserEntity,, nullable:
  true
}

)
user ? : UserEntity;
}
