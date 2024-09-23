import { Entity, PrimaryKey, Property } from '@mikro-orm/core';

@Entity({ schema: 'cstmr' })
export class ChecklistControl {
  @PrimaryKey({ columnType: 'int8' })
  callId!: string;

  @Property({ nullable: true })
  ustanovlenieKontakta1?: boolean;

  @Property({ nullable: true })
  ustanovlenieKontakta2?: boolean;

  @Property({ nullable: true })
  ustanovlenieKontakta3?: boolean;

  @Property({ nullable: true })
  viyasnenieParametrov1?: boolean;

  @Property({ nullable: true })
  viyasnenieParametrov2?: boolean;

  @Property({ nullable: true })
  viyasnenieParametrov3?: boolean;

  @Property({ nullable: true })
  poluchenieSoglasiya1?: boolean;

  @Property({ nullable: true })
  dopolnitelnayaProdazha1?: boolean;

  @Property({ nullable: true })
  borbaZaKlienta1?: boolean;

  @Property({ nullable: true })
  naznachenieShaga1?: boolean;

  @Property({ nullable: true })
  managerId?: number;

  @Property({ columnType: 'text', nullable: true })
  comment?: string;
}
