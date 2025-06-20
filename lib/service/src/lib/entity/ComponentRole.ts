import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Component } from './Component';
import { Role } from './Role';

@Entity({ schema: 'membership' })
export class ComponentRole {
	[OptionalProps]?: 'read' | 'write';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Component })
	component!: Component;

	@ManyToOne({ entity: () => Role })
	role!: Role;

	@Property({ default: false })
	read: boolean = false;

	@Property({ default: false })
	write: boolean = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
