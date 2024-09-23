import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class ChecklistVhod {
  @PrimaryKey({ columnType: 'int8' })
  callId!: string;

  @Property({ nullable: true })
  predstavlenie1?: boolean;

  @Property({ nullable: true })
  predstavlenie2?: boolean;

  @Property({ nullable: true })
  perevodNaScenariy1?: boolean;

  @Property({ nullable: true })
  perevodNaScenariy2?: boolean;

  @Property({ nullable: true })
  viyavleniePotenciala1?: boolean;

  @Property({ nullable: true })
  viyavleniePotenciala2?: boolean;

  @Property({ nullable: true })
  viyavleniePotrebnostey1?: boolean;

  @Property({ nullable: true })
  viyavleniePotrebnostey2?: boolean;

  @Property({ nullable: true })
  viyavleniePotrebnostey3?: boolean;

  @Property({ nullable: true })
  predlozhenie2?: boolean;

  @Property({ nullable: true })
  otrabotkaVozrazheniy1?: boolean;

  @Property({ nullable: true })
  otrabotkaVozrazheniy2?: boolean;

  @Property({ nullable: true })
  perevodKlientaNaZakaz1?: boolean;

  @Property({ nullable: true })
  perevodKlientaNaZakaz2?: boolean;

  @Property({ nullable: true })
  perevodKlientaNaZakaz3?: boolean;

  @Property({ nullable: true })
  naznachenieShaga1?: boolean;

  @Property({ nullable: true })
  managerId?: number;

  @Property({ columnType: 'text', nullable: true })
  comment?: string;
}
