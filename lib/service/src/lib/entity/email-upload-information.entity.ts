import { Entity, ManyToOne, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { EmailUploadEntity } from './email-upload.entity';
import { EmailUploadStatus } from '../enums/email-upload-status.enum';
import { PriceListEntity } from '../pricelist/price-list.entity';
import { UserEntity } from '../user/user.entity';

@Entity({
	schema: 'public',
	tableName: 'email_upload_information',
})
export class EmailUploadInformationEntity {
	@PrimaryKey()
	id!: number;

	@OneToMany(() => EmailUploadEntity, emailUpload => emailUpload.emailUploadInformation)
	emailUpload: EmailUploadEntity[];

	@Property({ nullable: false })
	originalRowNumber: number;

	@Property({ columnType: 'varchar(255)', nullable: true })
	fromAddress: string | null;

	@Property({ columnType: 'varchar(500)', nullable: false })
	filename: string;

	@Property({
		columnType: 'email_upload_status',
		nullable: false,
		default: EmailUploadStatus.PROCESSING,
	})
	status: EmailUploadStatus;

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
