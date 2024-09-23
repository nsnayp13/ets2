import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { DCountry } from './DCountry';

@Entity({ schema: 'cstmr' })
export class Region {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => DCountry })
  country!: DCountry;

  @Property({ length: 150 })
  nameRu!: string;

  @Property({ length: 150 })
  nameEn!: string;

  @Property({ columnType: 'numeric', nullable: true })
  lat?: string;

  @Property({ columnType: 'numeric', nullable: true })
  lon?: string;

  @Property({ length: 20, nullable: true })
  iso?: string;

  @Property({ columnType: 'int2', nullable: true })
  utc?: number;

  @Property({ length: 25, nullable: true })
  okato?: string;
}
