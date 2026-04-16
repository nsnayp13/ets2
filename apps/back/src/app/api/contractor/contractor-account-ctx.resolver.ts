import { Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { AccountEntity, isRequisitePrivateIndividual } from '@ets/service';
import { ContractorOutput } from './model/contractor.output';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { ClientDataLoader } from '../client/loaders/client.loader';
import { ContractorDataLoader } from './loaders/contractor.loader';
import { ContractorOutputMapper } from './mappers/contractor-output.mapper';

/**
 * Contractor Account Context Resolver — отдельный резолвер для контрагентов текущего аккаунта.
 * Используется на странице создания возврата: список контрагентов без передачи accountId в аргументах.
 */
@Resolver(() => ContractorOutput)
@UseGuards(AuthGuard)
export class ContractorAccountCtxResolver {
	constructor(
		private readonly clientDataLoader: ClientDataLoader,
		private readonly contractorDataLoader: ContractorDataLoader,
		private readonly contractorOutputMapper: ContractorOutputMapper,
	) {}

	@Query(() => [ContractorOutput], {
		name: 'contractorsAccountCtx',
		description:
			'Список контрагентов клиента текущего аккаунта (из контекста AuthGuard). Для формы создания возврата.',
	})
	async contractorsAccountCtx(@AccountCtx() account: AccountEntity): Promise<ContractorOutput[]> {
		if (!account?.id) {
			return [];
		}
		const client = await this.clientDataLoader.clientByAccount().load(account.id);
		if (!client?.id) {
			return [];
		}
		const contractors = await this.contractorDataLoader.contractorsByClient().load(client.id);
		const forRefundForm = contractors.filter(c => !isRequisitePrivateIndividual(c.type));
		return forRefundForm.map(entity => this.contractorOutputMapper.entityToOutput(entity));
	}
}
