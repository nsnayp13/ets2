import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class ChecklistCold {
  @Property({ nullable: true })
  obhodSekretarya1?: boolean;

  @Property({ nullable: true })
  obhodSekretarya2?: boolean;

  @Property({ nullable: true })
  obhodSekretarya3?: boolean;

  @Property({ nullable: true })
  obhodSekretarya4?: boolean;

  @Property({ nullable: true })
  obhodSekretarya5?: boolean;

  @Property({ columnType: 'int8' })
  callId!: string;

  @Property({ nullable: true })
  prezentaciya1?: boolean;

  @Property({ nullable: true })
  prezentaciya2?: boolean;

  @Property({ nullable: true })
  prezentaciya3?: boolean;

  @Property({ nullable: true })
  prezentaciya4?: boolean;

  @Property({ nullable: true })
  qualifClient1?: boolean;

  @Property({ nullable: true })
  qualifClient2?: boolean;

  @Property({ nullable: true })
  qualifClient3?: boolean;

  @Property({ nullable: true })
  viyavleniyePotreb1?: boolean;

  @Property({ nullable: true })
  viyavleniyePotreb2?: boolean;

  @Property({ nullable: true })
  viyavleniyePotreb3?: boolean;

  @Property({ nullable: true })
  viyavleniyePotreb4?: boolean;

  @Property({ nullable: true })
  otrabotkaVozrazheniy1?: boolean;

  @Property({ nullable: true })
  perevodClient1?: boolean;

  @Property({ nullable: true })
  perevodClient2?: boolean;

  @Property({ nullable: true })
  perevodClient3?: boolean;

  @Property({ nullable: true })
  naznachenieShaga1?: boolean;

  @Property({ nullable: true })
  managerId?: number;

  @Property({ columnType: 'text', nullable: true })
  comment?: string;

  @PrimaryKey()
  id!: number;
}
