import { Field, Int, ObjectType } from '@nestjs/graphql';

/**
 * Статусное сообщение для индикации процесса обработки GPT
 */
@ObjectType()
export class OfferRequestStatusOutput {
	@Field(() => Int)
	offerRequestId: number;

	@Field(() => String)
	status: 'typing' | 'analyzing' | 'processing' | 'searching' | 'thinking';

	@Field(() => String, { nullable: true })
	message?: string;

	@Field(() => String)
	action: 'show' | 'hide'; // show - показать статус, hide - скрыть статус
}
