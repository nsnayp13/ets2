import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { IsArray, IsOptional, ValidateNested } from 'class-validator';
import { RefundRequestAttachmentRefInput } from './refund-request-attachment-ref.input';

@InputType()
export class RefundRequestQualityAttachmentsInput {
	/** Фото упаковки детали с этикеткой (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	beforeInstallationPackagePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото детали с нанесенным на нее артикулом (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	beforeInstallationArticlePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений детали (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	beforeInstallationDamagePhotos?: RefundRequestAttachmentRefInput[] | null;

	/** Фото VIN автомобиля (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationVinPhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото пробега автомобиля (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationMileagePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Заключение СТО о неисправности (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationStoConclusion?: RefundRequestAttachmentRefInput[] | null;

	/** Заказ-наряд на установку (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationOrderNarad?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationDamagePhotos?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений сопряженных компонентов (после установки, если есть). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	@ValidateNested({ each: true })
	@IsOptional()
	@IsArray()
	afterInstallationRelatedComponentPhotos?: RefundRequestAttachmentRefInput[] | null;
}
