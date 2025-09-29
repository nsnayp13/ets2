import { Entity, ManyToOne, PrimaryKey, Property } from '@mikro-orm/core';
import { ProductEntity } from '../product/product.entity';
import { EmailUploadInformationEntity } from './email-upload-information.entity';

@Entity({
	schema: 'public',
	tableName: 'email_upload',
})
export class EmailUploadEntity {
	@PrimaryKey()
	id!: number;

	@Property({ columnType: 'int8', nullable: false })
	qty: number;

	@Property({ columnType: 'numeric', nullable: false })
	price: number;

	@Property({ columnType: 'numeric', nullable: true })
	priceWithMarkup?: number;

	@Property({ columnType: 'text', nullable: false })
	name: string;

	@ManyToOne({
		entity: () => EmailUploadInformationEntity,
		fieldName: 'email_upload_information_id',
		nullable: false,
	})
	emailUploadInformation: EmailUploadInformationEntity;

	@ManyToOne({
		entity: () => ProductEntity,
		fieldName: 'product_id',
		nullable: true,
		columnType: 'bigint',
	})
	product: ProductEntity;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;
}
