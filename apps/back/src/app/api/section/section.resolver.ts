import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { SectionRepository } from '@ets/service';
import { SectionOutput } from './section-output';

@Resolver(() => SectionOutput)
export class SectionResolver {
	constructor(private readonly sectionRepository: SectionRepository) {}

	@Query(() => [SectionOutput])
	async sections(): Promise<SectionOutput[]> {
		return this.sectionRepository.find({});
	}

	@Query(() => SectionOutput, { nullable: true })
	async section(@Args('id', { type: () => Int }) id: number): Promise<SectionOutput> {
		return this.sectionRepository.findOne({ id });
	}
}
