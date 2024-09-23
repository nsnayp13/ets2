import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Region } from './Region';

@Entity({ schema: 'cstmr' })
export class City {
  @PrimaryKey({ columnType: 'int8' })
  id!: string;

  @ManyToOne({ entity: () => Region })
  region!: Region;

  @Property({ length: 150 })
  nameRu!: string;

  @Property({ length: 150 })
  nameEn!: string;

  @Property({ columnType: 'numeric', nullable: true })
  lat?: string;

  @Property({ columnType: 'numeric', nullable: true })
  lon?: string;

  @Property({ length: 25, nullable: true })
  okato?: string;
}
