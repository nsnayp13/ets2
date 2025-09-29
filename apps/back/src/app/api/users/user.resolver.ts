import { Query, Resolver, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UserService } from '@ets/service';
import { GroupBy } from '../../enums/group-by.enum';
import { User, UserCreateInput, UserUpdateInput } from './model/user.model';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AuthorSummaryLoaderService } from '../../services/author-summary-loader.service';
import { RealizationSummaryFilterDto } from '../orders/dto/realization-summary-filter.dto';
import { SaleSummary } from '../realization/model/realization-filter.output';

@Resolver(() => User)
export class UserResolver {
	constructor(
		private userService: UserService,
		private authorSummaryLoader: AuthorSummaryLoaderService,
	) {}

	@Query(() => [User])
	async users(
		@Args('active', { type: () => Boolean, nullable: true }) active?: boolean,
		@Args('isFake', { type: () => Boolean, nullable: true }) isFake?: boolean,
		@Args('ids', { type: () => [Int], nullable: true }) ids?: number[],
	) {
		const filter: any = {};
		if (active !== undefined) {
			filter.active = active;
		}
		if (isFake !== undefined) {
			filter.isFake = isFake;
		}
		if (ids && ids.length > 0) {
			filter.id = { $in: ids };
		}
		return this.userService.getRepo().find(filter);
	}

	@Query(() => User, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number) {
		return this.userService.findOne(id);
	}

	@ResolveField(() => [SaleSummary])
	async summary(
		@Parent() user: User,
		@Args('groupBy', { type: () => [GroupBy], nullable: true }) groupBy?: GroupBy[],
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
		@Args('productIds', { type: () => [Number], nullable: true }) productIds?: number[],
		@Args('brandIds', { type: () => [Number], nullable: true }) brandIds?: number[],
		@Args('groupIds', { type: () => [Number], nullable: true }) groupIds?: number[],
		@Args('departmentIds', { type: () => [Number], nullable: true }) departmentIds?: number[],
		@Args('clientIds', { type: () => [Number], nullable: true }) clientIds?: number[],
		@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
		@Args('excludeContractorIds', { type: () => [Number], nullable: true })
		excludeContractorIds?: number[],
		@Args('excludeCompanyIds', { type: () => [Number], nullable: true })
		excludeCompanyIds?: number[],
	) {
		const filters: RealizationSummaryFilterDto = {
			groupBy,
			period: period ? [new Date(period[0]), new Date(period[1])] : undefined,
			productIds,
			brandIds,
			groupIds,
			departmentIds,
			authorIds: [user.id], // Фильтруем по конкретному автору
			clientIds,
			onlyWorkDays,
			excludeContractorIds,
			excludeCompanyIds,
		};

		// Используем DataLoader для оптимизации запросов
		return this.authorSummaryLoader.load(user.id, filters);
	}

	@Mutation(() => User)
	@UseGuards(AuthGuard)
	async createUser(@Args('input') input: UserCreateInput) {
		return this.userService.create({
			name: input.name,
			lastName: input.lastName ?? '',
			active: input.active ?? true,
		});
	}

	@Mutation(() => User)
	@UseGuards(AuthGuard)
	async updateUser(@Args('input') input: UserUpdateInput) {
		return this.userService.update(input.id, {
			name: input.name ?? '',
			lastName: input.lastName ?? '',
			active: input.active ?? true,
		});
	}

	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteUser(@Args('id', { type: () => Int }) id: number) {
		return this.userService.delete(id);
	}
}
