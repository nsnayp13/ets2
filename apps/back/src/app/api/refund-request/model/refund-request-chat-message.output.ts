import { Field, GraphQLISODateTime, Int, ObjectType } from '@nestjs/graphql';
import { FileOutput } from '../../file/model/file.output';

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

	@Field(() => Int)
	refundRequestId: number;

	@Field(() => String)
	text: string;

	/** 'customer' | 'manager' */
	@Field(() => String)
	userType: string;

	@Field(() => Int)
	userId: number;

	@Field(() => Boolean)
	isRead: boolean;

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
