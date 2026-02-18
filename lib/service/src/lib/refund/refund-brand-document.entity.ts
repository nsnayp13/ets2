import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundBrandResponsibleEntity } from './refund-brand-responsible.entity';

@Entity({ schema: 'public', tableName: 'refund_brand_documents' })
export class RefundBrandDocumentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => RefundBrandResponsibleEntity,
		fieldName: 'refund_brand_responsible',
	})
	refundBrandResponsible!: RefundBrandResponsibleEntity;

	@Property({ length: 255 })
	fileName!: string;

	@Property({ length: 500, nullable: true })
	filePath?: string;
}
