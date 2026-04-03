import { Field, ObjectType, Int, Float } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import type { AutoLoadEmailSettings } from '@ets/service';
import { PricelistCompositeUploadStatus } from './pricelist-composite-upload-status.enum';

@ObjectType()
export class PriceListOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String, { nullable: true })
	dateCreate?: string;

	@Field(() => String)
	status?: string;

	@Field(() => String)
	currencyId?: string;

	@Field(() => Float, { nullable: true })
	currencyValue?: number;

	@Field(() => Int, { nullable: true })
	deliveryDays?: number;

	@Field(() => Float)
	coef?: number;

	@Field(() => String)
	name?: string;

	@Field(() => String, { nullable: true })
	priceCode1c?: string;

	@Field(() => Int, { nullable: true })
	updateDays?: number;

	@Field(() => Boolean, { nullable: true })
	trusted?: boolean;

	// @Field(() => Int)
	// partnerId?: number;
	//
	// /** @deprecated Нужноиспользовать dataloader если тип будет зависеть от контекста, например если не нужны поля из DepartmentOutput */
	// @Field(() => DepartmentOutput, { nullable: true })
	// partner?: DepartmentOutput;
	//
	// @Field(() => Int)
	// type?: number;
	//
	// @Field(() => PriceTypeOutput, { nullable: true })
	// typeEntity?: PriceTypeOutput;

	@Field(() => Int, { nullable: true })
	deliveryProb?: number;

	@Field(() => Int, { nullable: true })
	deliveryProbId?: number;

	@Field(() => String, { nullable: true })
	minSum?: string;

	// @Field(() => Int)
	// multiplicitySaleTemplateId?: number;
	//
	// @Field(() => MultiplicitySaleTemplateOutput, { nullable: true })
	// multiplicitySaleTemplate?: MultiplicitySaleTemplateOutput;

	// Auto loading поля
	@Field(() => [String], { nullable: true })
	autoLoadingFormulas?: string[];

	@Field(() => String, { nullable: true })
	autoLoadingEmail?: string;

	@Field(() => Boolean, { nullable: true })
	autoLoadingEnabled?: boolean;

	@Field(() => GraphQLJSON, { nullable: true })
	autoLoadEmailSettings?: AutoLoadEmailSettings | null;

	@Field(() => [Int], { nullable: true })
	uploadMapping?: number[];

	@Field(() => String, { nullable: true })
	onecId?: string;

	// FK поля для DataLoaders
	@Field(() => Int, { nullable: true })
	departmentId?: number;

	@Field(() => Int, { nullable: true })
	typeId?: number;

	@Field(() => Int, { nullable: true })
	multiplicitySaleTemplateId?: number;

	@Field(() => Int, { nullable: true })
	contractorId?: number;

	// @Field(() => PriceListUploadOutput, { nullable: true })
	// priceListUploadLast?: PriceListUploadOutput | null;

	// @Field(() => [PriceListUploadOutput], { nullable: true })
	// priceListUploads?: PriceListUploadOutput[] | null;

	/**
	 * true — нет успешной загрузки или с последней успешной прошло больше суток, чем `updateDays`;
	 * null — не задан `updateDays` (нельзя оценить интервал).
	 */
	@Field(() => Boolean, { nullable: true })
	lastUploadOverdue?: boolean | null;

	@Field(() => PricelistCompositeUploadStatus, { nullable: true })
	uploadCompositeStatus?: PricelistCompositeUploadStatus | null;

	/** Подсказка для просрочки: дней или «не было загрузки»; null если не актуально. */
	@Field(() => String, { nullable: true })
	uploadCompositeOverdueHint?: string | null;
}
