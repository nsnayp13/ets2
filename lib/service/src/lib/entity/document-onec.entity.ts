import { Entity, OneToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { PriceListEntity } from '../pricelist/price-list.entity';

@Entity({ schema: 'public', tableName: 'document_onec' })
export class DocumentOnecEntity {
	@PrimaryKey({ columnType: 'bigint', fieldName: 'document_id' })
	documentId!: number;

	@Property({ columnType: 'bigint', nullable: false, default: 0 })
	version!: number;

	@Property({ columnType: 'uuid', nullable: false, fieldName: 'onec_id' })
	onecId!: string;

	@Property({ nullable: false, default: false, fieldName: 'signed_doc_received' })
	signedDocReceived = false;

	@Property({ nullable: false, default: true })
	posted = true;

	@OneToOne(() => PriceListEntity, { nullable: true, mappedBy: 'documentOnec' })
	priceList?: PriceListEntity | null;
}
