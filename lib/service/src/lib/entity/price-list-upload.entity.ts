import { Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { PriceListUploadProductEntity } from './price-list-upload-product.entity';
import { PriceListUploadStatus } from '../enums/price-list-upload-status.enum';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { UserEntity } from '../user/user.entity';

@Entity({
	schema: 'public',
	tableName: 'price_list_upload',
})
export class PriceListUploadEntity {
	@PrimaryKey()
	id!: number;

	@OneToMany(() => PriceListUploadProductEntity, product => product.priceListUpload)
	products: PriceListUploadProductEntity[];

	@Property({ nullable: false })
	originalRowNumber: number;

	@Property({ columnType: 'varchar(255)', nullable: true })
	fromAddress: string | null;

	@Property({ columnType: 'varchar(500)', nullable: false })
	filename: string;

	@Property({ columnType: 'varchar(1000)', nullable: true })
	filepath: string | null;

	@Property({ columnType: 'text', nullable: true })
	errorMessage: string | null;

	@Property({
		columnType: 'price_list_upload_status',
		nullable: false,
		default: PriceListUploadStatus.PROCESSING,
	})
	status: PriceListUploadStatus;

	@Property({ columnType: 'varchar(255)', nullable: true, fieldName: 'job_id' })
	jobId: string | null;

	@Property({ nullable: true, fieldName: 'valid_rows' })
	validRows: number | null;

	@Property({ columnType: 'int4', nullable: true, fieldName: 'chatgpt_attempts' })
	chatgptAttempts: number | null;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dm' })
	dateUpdate: Date;

	@ManyToOne({ entity: () => PriceListEntity, nullable: true, fieldName: 'pricelist_id' })
	pricelist?: PriceListEntity | null;

	@ManyToOne({ entity: () => UserEntity, nullable: true, fieldName: 'user_id' })
	user?: UserEntity | null;
}
