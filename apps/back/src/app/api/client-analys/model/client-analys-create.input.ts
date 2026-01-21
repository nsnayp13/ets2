import { Field, Int, InputType } from '@nestjs/graphql';
import { ClientAnalysCreateType } from '@ets/service';
import { IsInt } from 'class-validator';

/**
 * ClientAnalys Create Input
 *
 * @description GraphQL InputType для создания анализа клиента.
 * Имплементирует ClientAnalysCreateType из lib/service.
 */
@InputType()
export class ClientAnalysCreateInput implements ClientAnalysCreateType {
	@Field(() => Int)
	@IsInt()
	clientId: number;
}
