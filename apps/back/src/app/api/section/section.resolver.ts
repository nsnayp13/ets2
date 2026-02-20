import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { SectionRepository } from '@ets/service';
import { SectionOutput } from './section-output';
import { SectionOutputMapper } from './section-output.mapper';
import { AuthGuard } from '../../guards/auth.guard';

@Resolver(() => SectionOutput)
@UseGuards(AuthGuard)
export class SectionResolver {
	constructor(
		private readonly sectionRepository: SectionRepository,
		private readonly sectionOutputMapper: SectionOutputMapper,
	) {}

	@Query(() => [SectionOutput])
	async sections(): Promise<SectionOutput[]> {
		const entities = await this.sectionRepository.find({});
		return entities.map(entity => this.sectionOutputMapper.entityToOutput(entity));
	}

	@Query(() => SectionOutput, { nullable: true })
	async section(@Args('id', { type: () => Int }) id: number): Promise<SectionOutput | null> {
		const entity = await this.sectionRepository.findOne({ id });
		if (!entity) {
			return null;
		}
		return this.sectionOutputMapper.entityToOutput(entity);
	}
}
