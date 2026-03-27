import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { FileOutput } from '../../file/model/file.output';
import type { RefundRequestId } from './refund-request-id.type';
import { RefundRequestIdScalar } from '../refund-request-id.scalar';

/**
 * @deprecated Используйте files (через fileIds). Оставлено для совместимости с legacy данными.
 */
@ObjectType()
export class RefundRequestChatAttachmentOutput {
	@Field(() => Int)
	id: number;

	@Field(() => String)
	filename: string;

	@Field(() => String)
	filepath: string;
}

@ObjectType()
export class RefundRequestChatMessageOutput {
	@Field(() => Int)
	id: number;

	@Field(() => RefundRequestIdScalar)
	refundRequestId: RefundRequestId;

	@Field(() => String)
	text: string;

	/** 'customer' | 'manager' */
	@Field(() => String)
	userType: string;

	@Field(() => Int)
	userId: number;

	@Field(() => Boolean)
	isRead: boolean;

	@Field(() => Boolean)
	isClient: boolean;

	@Field(() => GraphQLISODateTime)
	dateCreate: Date;

	@Field(() => [Int], { nullable: true })
	fileIds?: number[] | null;

	/** Резолвится через @ResolveField в RefundRequestChatMessageOutputResolver */
	files?: FileOutput[] | null;

	/**
	 * @deprecated Используйте files. Оставлено для совместимости с legacy данными.
	 */
	@Field(() => [RefundRequestChatAttachmentOutput])
	attachments: RefundRequestChatAttachmentOutput[];
}
