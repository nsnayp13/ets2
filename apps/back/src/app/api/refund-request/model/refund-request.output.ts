import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { GraphQLJSON } from 'graphql-type-json';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';
import { RefundRequestQualitySubtype } from './refund-request-quality-subtype.enum';
import type { RefundRequestQualitySubtypeType } from '@ets/service';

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

	@Field(() => GraphQLJSON, { nullable: true })
	bitrix?: { dealId?: string; chatId?: string; contactId?: string; leadId?: number } | null;
}
