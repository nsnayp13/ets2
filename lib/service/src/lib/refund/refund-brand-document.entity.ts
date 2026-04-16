import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { RefundBrandResponsibleEntity } from './refund-brand-responsible.entity';

/**
 * @deprecated Хранение документов перенесено на {@link RefundBrandResponsibleEntity.fileIds} → `public.file`.
 * Таблица `refund_brand_documents` сохраняется для обратной совместимости и одноразовой миграции.
 */
@Entity({ schema: 'public', tableName: 'refund_brand_documents' })
export class RefundBrandDocumentEntity {
	@PrimaryKey({ columnType: 'int8' })
	id!: number;

	@ManyToOne({
		entity: () => RefundBrandResponsibleEntity,
		fieldName: 'refund_brand_responsible',
	})
	refundBrandResponsible!: RefundBrandResponsibleEntity;

	@Property({ length: 255, fieldName: 'filename' })
	fileName!: string;

	@Property({ length: 10, fieldName: 'ext' })
	ext!: string;

	@Property({ length: 500, nullable: true, fieldName: 'filepath' })
	filePath?: string;
}
