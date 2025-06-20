import { Entity, ManyToOne, OneToOne, PrimaryKey } from '@mikro-orm/core';
import { Brand } from './Brand';
import { UserEntity } from './UserEntity';

@Entity()
export class RefundBrandResponsible {
	@PrimaryKey({ columnType: 'int8' })
	id!: string;

	@ManyToOne({ entity: () => UserEntity })
	user!: UserEntity;

	@OneToOne({ entity: () => Brand, nullable: true, unique: 'brand_id' })
	brand?: Brand;
}
