import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class MigrationVersions {
  @PrimaryKey({ length: 14 })
  version!: string;

  @Property()
  executedAt!: Date;
}
