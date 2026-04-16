import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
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

	/** Идентификаторы `public.file` — документы настроек возврата по бренду (как `MeetingEntity.fileIds`, `LoyaltyProductEntity.fileIds`). */
	@Property({ type: 'integer[]', nullable: true, default: null, fieldName: 'file_ids' })
	fileIds: number[] | null = null;
}
