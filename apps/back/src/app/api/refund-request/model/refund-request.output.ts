import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';
import { RefundRequestQualitySubtype } from './refund-request-quality-subtype.enum';
import type { RefundRequestQualitySubtypeType } from '@ets/service';
import { BigIntScalar } from '../../../scalars/bigint.scalar';

@ObjectType()
export class RefundRequestOutput {
	@Field(() => RefundRequestIdScalar)
	id: RefundRequestId;

	@Field(() => String, { nullable: true })
	uuid?: string | null;

	@Field(() => Int, { nullable: true })
	contractorId?: number | null;

	@Field(() => Int, { nullable: true })
	customerId?: number | null;

	@Field(() => Int, { nullable: true })
	brandId?: number | null;

	@Field(() => Int, { nullable: true })
	reasonId?: number | null;

	@Field(() => RefundRequestQualitySubtype, { nullable: true })
	qualitySubtype?: RefundRequestQualitySubtypeType | null;

	@Field(() => Int, { nullable: true })
	statusId?: number | null;

	@Field(() => Boolean)
	isDraft!: boolean;

	@Field(() => String)
	contactFullName: string;

	@Field(() => String, { nullable: true })
	contactFullNameRp?: string | null;

	@Field(() => String, { nullable: true })
	contactPosition?: string | null;

	@Field(() => String, { nullable: true })
	contactPositionRp?: string | null;

	@Field(() => String)
	documentNumber: string;

	@Field(() => GraphQLISODateTime, { nullable: true })
	documentDate?: Date | null;

	@Field(() => GraphQLISODateTime, { nullable: true })
	dateCreate?: Date | null;

	@Field(() => String, { nullable: true })
	documentOriginNumber?: string | null;

	@Field(() => GraphQLISODateTime, { nullable: true })
	documentOriginDate?: Date | null;

	/** PK строки `ordr.realization`, связанной с заявкой (не Bitrix). */
	@Field(() => BigIntScalar, { nullable: true })
	realizationId?: number | null;

	/** Ref_Key документа реализации в 1С (`ordr.realization.onec_id`) — для ссылки в тонком клиенте на фронте. */
	@Field(() => String, { nullable: true })
	realizationOnecId?: string | null;

	/**
	 * Флаг менеджера при согласовании (например «везти на склад»).
	 * Хранится в колонке БД, не в jsonb Bitrix.
	 */
	@Field(() => Boolean, { nullable: true })
	deliverToWarehouse?: boolean | null;

	/** Есть непрочитанные сообщения от клиента в чате заявки (для менеджера). */
	@Field(() => Boolean)
	hasUnreadCustomerChat!: boolean;

	@Field(() => GraphQLJSON, { nullable: true })
	bitrix?: {
		dealId?: string;
		chatId?: string;
		contactId?: string;
		leadId?: number;
	} | null;
}
