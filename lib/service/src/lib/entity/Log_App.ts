import { Entity, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app', tableName: 'log' })
export class Log_App {
  [OptionalProps]?: 'dc';

  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @Property({ length: 100, nullable: true })
  tableName?: string;

  @Property({ columnType: 'text', nullable: true })
  params?: string;

  @Property({ defaultRaw: 'now()' })
  dc!: Date;

  @Property({ fieldName: '_version', length: 6, nullable: true })
  Version?: Date;
}
