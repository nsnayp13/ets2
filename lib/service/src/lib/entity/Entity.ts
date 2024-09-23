import { Entity as E, ManyToOne, PrimaryKey, Property, Unique } from '@mikro-orm/core';
import { EntityParamType } from './EntityParamType';

@E()
@Unique({ name: 'entity_idx', properties: ['tableSchema', 'tableName'] })
export class Entity {
  @Property({ length: 255, nullable: true })
  tableSchema?: string;

  @Property({ length: 255, nullable: true })
  tableName?: string;

  @PrimaryKey({ columnType: 'int2' })
  id!: number;

  @Unique({ name: 'entity_name_app_key' })
  @Property({ length: 255, nullable: true })
  nameApp?: string;

  @Unique({ name: 'entity_name_site_key' })
  @Property({ length: 255, nullable: true })
  nameSite?: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ columnType: 'text', nullable: true })
  rowIdName?: string;

  @ManyToOne({ entity: () => EntityParamType, fieldName: 'row_id_type', nullable: true })
  rowIdType?: EntityParamType;
}
