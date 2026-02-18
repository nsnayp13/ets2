import { Entity, ManyToOne, PrimaryKey } from '@mikro-orm/core';
import { UserEntity } from '../user/user.entity';
import { BrandEntity } from '../testEntity/brand.entity';

@Entity({ schema: 'public', tableName: 'refund_brand_responsible' })
export class RefundBrandResponsibleEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({ entity: () => UserEntity, fieldName: 'user_id' })
	user!: UserEntity;

	@ManyToOne({ entity: () => BrandEntity, fieldName: 'brand_id' })
	brand!: BrandEntity;
}
