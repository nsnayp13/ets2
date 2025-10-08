import { Query, Resolver, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UserFieldsType, UserService } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AuthorSummaryLoaderService } from '../../services/author-summary-loader.service';
import { DepartmentOutput } from '../department/department.model';
import { PartnerOutput } from '../partner/partner.output';
import { UserOutput } from './model/user.output';
import { UserExtOutput } from './model/user-ext.output';
import { UserCreateInput } from './model/user-create.input';
import { UserUpdateInput } from './model/user-update.input';

@Resolver(() => UserOutput)
export class UserResolver {
	constructor(
		private userService: UserService,
		private authorSummaryLoader: AuthorSummaryLoaderService,
	) {}

	@Query(() => [UserOutput])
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
		return this.userService
			.getRepo()
			.find(filter, { populate: ['userExts.provider', 'partner', 'department'] });
	}

	@Query(() => UserOutput, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number) {
		return this.userService
			.getRepo()
			.findOne({ id }, { populate: ['userExts.provider', 'partner', 'department'] });
	}

	@ResolveField(() => Int, { nullable: true })
	customerId(@Parent() user: UserFieldsType): number | null {
		return user.customerId ?? null;
	}

	@ResolveField(() => Int, { nullable: true })
	partnerId(@Parent() user: UserFieldsType): number | null {
		return user.partner?.id ?? null;
	}

	@ResolveField(() => PartnerOutput, { nullable: true })
	partner(@Parent() user: UserFieldsType): PartnerOutput | null {
		return user.partner ?? null;
	}

	@ResolveField(() => Int, { nullable: true })
	departmentId(@Parent() user: UserFieldsType): number | null {
		return user.department?.id ?? null;
	}

	@ResolveField(() => DepartmentOutput, { nullable: true })
	department(@Parent() user: UserFieldsType): DepartmentOutput | null {
		return user.department;
	}

	@ResolveField(() => [UserExtOutput], { nullable: true })
	userExts(@Parent() user: UserFieldsType): UserExtOutput[] | null {
		return user.userExts;
	}

	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async createUser(@Args('input') input: UserCreateInput) {
		return this.userService.create(input);
	}

	@Mutation(() => UserOutput)
	@UseGuards(AuthGuard)
	async updateUser(@Args('input') input: UserUpdateInput) {
		return this.userService.update(input.id, input);
	}

	@Mutation(() => Boolean)
	@UseGuards(AuthGuard)
	async deleteUser(@Args('id', { type: () => Int }) id: number) {
		return this.userService.delete(id);
	}

	// @ResolveField(() => [SaleSummary])
	// async summary(
	// 	@Parent() user: User,
	// 	@Args('groupBy', { type: () => [GroupBy], nullable: true }) groupBy?: GroupBy[],
	// 	@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
	// 	@Args('productIds', { type: () => [Number], nullable: true }) productIds?: number[],
	// 	@Args('brandIds', { type: () => [Number], nullable: true }) brandIds?: number[],
	// 	@Args('groupIds', { type: () => [Number], nullable: true }) groupIds?: number[],
	// 	@Args('departmentIds', { type: () => [Number], nullable: true }) departmentIds?: number[],
	// 	@Args('clientIds', { type: () => [Number], nullable: true }) clientIds?: number[],
	// 	@Args('onlyWorkDays', { type: () => Boolean, nullable: true }) onlyWorkDays?: boolean,
	// 	@Args('excludeContractorIds', { type: () => [Number], nullable: true })
	// 	excludeContractorIds?: number[],
	// 	@Args('excludeCompanyIds', { type: () => [Number], nullable: true })
	// 	excludeCompanyIds?: number[],
	// ) {
	// 	const filters: RealizationSummaryFilterDto = {
	// 		groupBy,
	// 		period: period ? [new Date(period[0]), new Date(period[1])] : undefined,
	// 		productIds,
	// 		brandIds,
	// 		groupIds,
	// 		departmentIds,
	// 		authorIds: [user.id], // Фильтруем по конкретному автору
	// 		clientIds,
	// 		onlyWorkDays,
	// 		excludeContractorIds,
	// 		excludeCompanyIds,
	// 	};
	//
	// 	// Используем DataLoader для оптимизации запросов
	// 	return this.authorSummaryLoader.load(user.id, filters);
	// }
}
