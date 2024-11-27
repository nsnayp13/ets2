import {Entity, ManyToOne, OptionalProps, PrimaryKey, Property, Ref} from '@mikro-orm/core';
import {TaskEntityType} from './TaskEntityType';
import {UserEntity} from './UserEntity';

@Entity({schema: 'mngr'})
export class Task {
  [OptionalProps]?: 'dateCreate';

  @PrimaryKey({columnType: 'int8'})
  id!: string;

  @Property({length: 6, defaultRaw: 'now()'})
  dateCreate!: Date;

  @Property({length: 6})
  dateStart!: Date;

  @Property({length: 6, nullable: true})
  dateDeadline?: Date;

  @Property({length: 6, nullable: true})
  dateClose?: Date;

  @ManyToOne({
      entity: () => UserEntity, nullable:
        true
      ,
      ref: true
    }
  )
  owner ?: Ref<UserEntity>;

  @ManyToOne({
    entity: () => UserEntity, nullable:
      true, ref:
      true
  })
  user!
    :
    Ref<UserEntity>;

  @ManyToOne({
    entity: () => TaskEntityType, nullable:
      true
  })
  entityType ?: TaskEntityType;

  @Property({columnType: 'int8', nullable: true})
  entityId ?: string;

  @Property()
  title!
    :
    string;

  @Property({nullable: true})
  shortDescription ?: string;

  @Property({columnType: 'text', nullable: true})
  content ?: string;

  @Property()
  typeId!
    :
    number;

  @Property({length: 6})
  dateWaitEnd!
    :
    Date;

  @Property({columnType: 'int8', nullable: true})
  groupId ?: string;

  @Property({nullable: true})
  priorityId ?: number;

  @Property({nullable: true})
  forEveryClient ?: boolean;

  @Property({nullable: true})
  type
    ?: string;
}
