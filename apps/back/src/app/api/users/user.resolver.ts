import { Query, Resolver, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UserEntity, UserService, UserFieldsType } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { PartnerOutput } from '../partner/partner.output';
import { UserOutput } from './model/user.output';
import { UserExtOutput } from './model/user-ext.output';
import { UserCreateInput } from './model/user-create.input';
import { UserUpdateInput } from './model/user-update.input';
import { PartnerDataLoader } from './loaders/partner.loader';
import { UserExtDataLoader } from './loaders/user-ext.loader';
import { PartnerOutputMapper } from '../partner/partner-output.mapper';
import { UserExtOutputMapper } from './mappers/user-ext-output.mapper';
import { UserOutputMapper } from './mappers/user-output.mapper';

@Resolver(() => UserOutput)
export class UserResolver {
	constructor(
		private readonly userService: UserService,
		private readonly partnerDataLoader: PartnerDataLoader,
		private readonly userExtDataLoader: UserExtDataLoader,
		private readonly partnerOutputMapper: PartnerOutputMapper,
		private readonly userExtOutputMapper: UserExtOutputMapper,
		private readonly userOutputMapper: UserOutputMapper,
	) {}

	@Query(() => [UserOutput])
	async users(
		@Args('active', { type: () => Boolean, nullable: true }) active?: boolean,
		@Args('isFake', { type: () => Boolean, nullable: true }) isFake?: boolean,
		@Args('ids', { type: () => [Int], nullable: true }) ids?: number[],
	): Promise<UserOutput[]> {
		const filter: Record<string, unknown> = {};
		if (active !== undefined) {
			filter.active = active;
		}
		if (isFake !== undefined) {
			filter.isFake = isFake;
		}
		if (ids && ids.length > 0) {
			filter.id = { $in: ids };
		}
		const entities = await this.userService.getRepo().find(filter, {
			populate: ['partner', 'department'],
		});
		const fields = entities.map(e => this.entityToFields(e));
		return fields.map(f => this.userOutputMapper.fieldsToOutput(f));
	}

	@Query(() => UserOutput, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number): Promise<UserOutput | null> {
		const fields = await this.userService.findOne(id);
		return fields ? this.userOutputMapper.fieldsToOutput(fields) : null;
	}

	/**
	 * Вспомогательный метод для маппинга Entity → Fields
	 * (временно, пока не все запросы используют сервис)
	 */
	private entityToFields(entity: UserEntity): UserFieldsType {
		return {
			id: entity.id,
			name: entity.name ?? null,
			secondName: entity.secondName ?? null,
			lastName: entity.lastName ?? null,
			active: entity.active ?? true,
			departmentId: entity.department?.id ?? null,
			customerId: entity.customerId ?? null,
			partnerId: entity.partner?.id ?? null,
			email: entity.email ?? null,
			phoneWork: entity.phoneWork ?? null,
			showInListManager: entity.showInListManager ?? false,
			showInMonitor: entity.showInMonitor ?? false,
			userExts: [],
			partner: null,
			department: null,
		};
	}

	@ResolveField(() => PartnerOutput, { nullable: true })
	async partner(@Parent() user: UserOutput): Promise<PartnerOutput | null> {
		if (!user.partnerId) {
			return null;
		}
		const partnerEntity = await this.partnerDataLoader.partner().load(user.partnerId);
		return partnerEntity ? this.partnerOutputMapper.entityToOutput(partnerEntity) : null;
	}

	@ResolveField(() => [UserExtOutput], { nullable: true })
	async userExts(@Parent() user: UserOutput): Promise<UserExtOutput[]> {
		const userExtEntities = await this.userExtDataLoader.userExts().load(user.id);
		return userExtEntities.map(entity => this.userExtOutputMapper.entityToOutput(entity));
	}

	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async createUser(@Args('input') input: UserCreateInput): Promise<UserOutput> {
		const fields = await this.userService.create(input);
		return this.userOutputMapper.fieldsToOutput(fields);
	}

	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async updateUser(@Args('input') input: UserUpdateInput): Promise<UserOutput> {
		const fields = await this.userService.update(input.id, input);
		return this.userOutputMapper.fieldsToOutput(fields);
	}

	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteUser(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.userService.delete(id);
	}
}
