import { Entity, OneToMany, PrimaryKey, Property } from '@mikro-orm/core';
import { EmailUploadEntity } from './email-upload.entity';

@Entity({
	schema: 'public',
	tableName: 'email_upload_information',
})
export class EmailUploadInformationEntity {
	@PrimaryKey()
	id!: number;

	@OneToMany(() => EmailUploadEntity, emailUpload => emailUpload.emailUploadInformation)
	emailUpload: EmailUploadEntity[];

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dc' })
	dateCreate: Date;

	@Property({ length: 6, defaultRaw: 'now()', fieldName: 'dm' })
	dateUpdate: Date;
}
