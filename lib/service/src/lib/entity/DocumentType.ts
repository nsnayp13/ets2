import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity()
export class DocumentType {
  @PrimaryKey()
  id!: number;

  @Property()
  name!: string;

  @Property()
  metadataName!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @Property({ fieldName: 'code_1c', nullable: true })
  code1c?: number;
}
