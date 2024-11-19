import {Entity, ManyToOne, PrimaryKey, Property} from '@mikro-orm/core';
import {Partner} from './Partner';
import {UserEntity} from './UserEntity';

@Entity({schema: 'mngr'})
export class Department {
  @PrimaryKey()
  id!: number;

  @Property({length: 100, nullable: true})
  title?: string;

  @ManyToOne({
      entity: () => Department, nullable:
        true
    }
  )
  parent ?: Department;

  @ManyToOne({
    entity: () => UserEntity, nullable:
      true
  })
  headUser ?: UserEntity;

  @ManyToOne({
    entity: () => Partner, nullable:
      true
  })
  partner ?: Partner;
}
