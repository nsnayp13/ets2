import { Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { EmailUploadEntity } from './email-upload.entity';
import { EmailUploadStatus } from '../enums/email-upload-status.enum';

@Entity({
	schema: 'public',
	tableName: 'email_upload_information',
})
export class EmailUploadInformationEntity {
	@PrimaryKey()
	id!: number;

	@OneToMany(() => EmailUploadEntity, emailUpload => emailUpload.emailUploadInformation)
	emailUpload: EmailUploadEntity[];

	@Property({ columnType: 'int8', nullable: false })
	originalRowNumber: number;

	@Property({ columnType: 'varchar(255)', nullable: false })
	from: string;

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

	@Property({ columnType: 'int8', nullable: true, fieldName: 'valid_rows' })
	validRows: number | null;

	@Property({ columnType: 'int4', nullable: true, fieldName: 'chatgpt_attempts' })
	chatgptAttempts: number | null;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dm' })
	dateUpdate: Date;
}
