import { Resolver, Query, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { SectionRepository, UserRepository } from '@ets/service';
import { SectionOutput } from './section-output';
import { SectionOutputMapper } from './section-output.mapper';
import { AuthGuard } from '../../guards/auth.guard';
import { UserBaseOutput } from '../users/model/user-base.output';
import { UserOutput } from '../users/model/user.output';
import { UserBaseOutputMapper } from '../users/mappers/user-base-output.mapper';
import { UserOutputMapper } from '../users/mappers/user-output.mapper';

@Resolver(() => SectionOutput)
@UseGuards(AuthGuard)
export class SectionResolver {
	constructor(
		private readonly sectionRepository: SectionRepository,
		private readonly sectionOutputMapper: SectionOutputMapper,
		private readonly userRepository: UserRepository,
		private readonly userBaseOutputMapper: UserBaseOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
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

	@ResolveField(() => UserBaseOutput, { nullable: true })
	async headUser(@Parent() section: SectionOutput): Promise<UserBaseOutput | null> {
		const entity = await this.sectionRepository.findOne(
			{ id: section.id },
			{ populate: ['userHead.photoFile'] as const },
		);
		if (!entity?.userHead) {
			return null;
		}
		return this.userBaseOutputMapper.entityToOutput(entity.userHead);
	}

	@ResolveField(() => [UserOutput])
	async users(@Parent() section: SectionOutput): Promise<UserOutput[]> {
		const entities = await this.userRepository.filter({
			sectionsIds: [section.id],
			active: true,
		});
		await this.userRepository.populate(entities, ['photoFile']);
		return [...entities]
			.sort((a, b) => (a.lastName || '').localeCompare(b.lastName || '', 'ru'))
			.map(e => this.userOutputMapper.entityToOutput(e));
	}
}
