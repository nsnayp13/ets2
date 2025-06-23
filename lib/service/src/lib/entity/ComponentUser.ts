import { Entity, ManyToOne, OptionalProps, PrimaryKey, Property } from '@mikro-orm/core';
import { Component } from './Component';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'membership' })
export class ComponentUser {
	[OptionalProps]?: 'read' | 'write';

	@PrimaryKey()
	id!: number;

	@ManyToOne({ entity: () => Component })
	component!: Component;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@Property({ default: false })
	read: boolean = false;

	@Property({ default: false })
	write: boolean = false;

	@Property({ columnType: 'text', nullable: true })
	description?: string;
}
