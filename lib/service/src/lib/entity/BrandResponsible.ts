import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { Brand } from './Brand';
import { UserEntity } from './UserEntity';

@Entity({ schema: 'prdt' })
export class BrandResponsible {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => Brand })
	brandMain!: Brand;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;
}
