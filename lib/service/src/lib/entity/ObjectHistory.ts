import {Entity, Index, ManyToOne, OptionalProps, PrimaryKey, Property} from '@mikro-orm/core';
import {Module} from './Module';
import {UserEntity} from './UserEntity';

@Entity()
export class ObjectHistory {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Index({name: 'object_history_idx'})
  @Property({length: 255})
  entityName!: string;

  @Index({name: 'object_history_idx1'})
  @Property({length: 255})
  propertyName!: string;

  @Index({name: 'object_history_idx2'})
  @Property({columnType: 'text', nullable: true})
  value?: string;

@ManyToOne({entity: () => UserEntity,, index:
  'object_history_idx3'
}

)
user!
:
UserEntity;

@Index({name: 'object_history_idx4'})
@Property({length: 6, defaultRaw: 'now()'})
dateCreate!
:
Date;

@ManyToOne({entity: () => Module,, index:
'object_history_idx5'
})
module!
:
Module;

@Index({name: 'object_history_idx6'})
@Property({columnType: 'int8'})
entityId!
:
string;
}
