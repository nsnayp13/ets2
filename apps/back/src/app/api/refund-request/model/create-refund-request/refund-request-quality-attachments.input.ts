import { Field, InputType } from '@nestjs/graphql';
import { Type } from 'class-transformer';
import { RefundRequestAttachmentRefInput } from './refund-request-attachment-ref.input';

@InputType()
export class RefundRequestQualityAttachmentsInput {
	/** Фото упаковки детали с этикеткой (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	beforeInstallationPackagePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото детали с нанесенным на нее артикулом (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	beforeInstallationArticlePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений детали (до установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	beforeInstallationDamagePhotos?: RefundRequestAttachmentRefInput[] | null;

	/** Фото VIN автомобиля (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationVinPhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Фото пробега автомобиля (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationMileagePhoto?: RefundRequestAttachmentRefInput[] | null;

	/** Заключение СТО о неисправности (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationStoConclusion?: RefundRequestAttachmentRefInput[] | null;

	/** Заказ-наряд на установку (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationOrderNarad?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений (после установки). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationDamagePhotos?: RefundRequestAttachmentRefInput[] | null;

	/** Фото повреждений сопряженных компонентов (после установки, если есть). */
	@Field(() => [RefundRequestAttachmentRefInput], { nullable: true })
	@Type(() => RefundRequestAttachmentRefInput)
	afterInstallationRelatedComponentPhotos?: RefundRequestAttachmentRefInput[] | null;
}
