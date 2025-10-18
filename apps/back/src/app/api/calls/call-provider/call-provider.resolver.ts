import { Query, Resolver, Args, Int } from '@nestjs/graphql';
import { CallProviderService } from '@ets/service';
import { CallProviderOutput } from './call-provider.output';

@Resolver(() => CallProviderOutput)
export class CallProviderResolver {
	constructor(private readonly callProviderService: CallProviderService) {}

	@Query(() => [CallProviderOutput])
	async callProviders(): Promise<CallProviderOutput[]> {
		const providers = await this.callProviderService.findAll();
		return providers.map(provider => ({
			id: provider.id,
			name: provider.name,
		}));
	}

	@Query(() => CallProviderOutput, { nullable: true })
	async callProvider(
		@Args('id', { type: () => Int }) id: number,
	): Promise<CallProviderOutput | null> {
		const providers = await this.callProviderService.findAll();
		const provider = providers.find(p => p.id === id);
		return provider ? { id: provider.id, name: provider.name } : null;
	}
}
