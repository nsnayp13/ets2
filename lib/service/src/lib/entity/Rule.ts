import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { Component } from './Component';

@Entity({ schema: 'membership' })
export class Rule {
  @PrimaryKey()
  id!: number;

  @Property({ length: 50 })
  name!: string;

  @Property({ columnType: 'text', nullable: true })
  description?: string;

  @ManyToOne({ entity: () => Component })
  component!: Component;
}
