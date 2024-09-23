import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'app' })
export class SrcZfcatalogtreescndlvl {
  @PrimaryKey()
  id!: number;

  @Property({ nullable: true })
  picPos?: string;

  @Property()
  materialNumber!: string;

  @Property({ nullable: true })
  materialNumberParent?: string;

  @Property({ nullable: true })
  chassisNumber?: string;

  @Property({ nullable: true })
  name?: string;

  @Property({ nullable: true })
  catalogCount?: string;

  @Property({ nullable: true })
  measuringUnit?: string;

  @Property({ nullable: true })
  techInfo?: string;

  @Property({ nullable: true })
  dimensionNumber?: string;

  @Property({ nullable: true })
  repairKit?: string;

  @Property({ nullable: true })
  altMaterial?: string;

  @Property({ fieldName: 'have_a_child', nullable: true })
  haveAChild?: boolean;

  @Property({ nullable: true })
  childReaded?: boolean;

  @Property({ nullable: true })
  comment?: string;

  @Property({ length: 6, nullable: true, defaultRaw: 'now()' })
  requestDate?: Date;

  @Property({ nullable: true })
  vesButo?: string;

  @Property({ nullable: true })
  edIzmer?: string;

  @Property({ nullable: true })
  factory?: string;

  @Property({ nullable: true })
  factoryCount?: number;
}
