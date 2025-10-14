import { Query, Resolver, Mutation, Args, Int, ResolveField, Parent } from '@nestjs/graphql';
import { UserService, UserFieldsType } from '@ets/service';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { PartnerOutput } from '../partner/partner.output';
import { DepartmentOutput } from '../department/department.model';
import { AccountBase } from '../accounts/model/account-base.model';
import { UserOutput } from './model/user.output';
import { UserExtOutput } from './model/user-ext.output';
import { UserCreateInput } from './model/user-create.input';
import { UserUpdateInput } from './model/user-update.input';
import { PartnerDataLoader } from './loaders/partner.loader';
import { DepartmentDataLoader } from './loaders/department.loader';
import { CustomerDataLoader } from './loaders/customer.loader';
import { UserExtDataLoader } from './loaders/user-ext.loader';
import { PartnerOutputMapper } from '../partner/partner-output.mapper';
import { DepartmentOutputMapper } from '../department/department-output.mapper';
import { AccountBaseOutputMapper } from '../accounts/account-base-output.mapper';
import { UserExtOutputMapper } from './mappers/user-ext-output.mapper';
import { UserOutputMapper } from './mappers/user-output.mapper';

@Resolver(() => UserOutput)
export class UserResolver {
	constructor(
		private readonly userService: UserService,
		private readonly partnerDataLoader: PartnerDataLoader,
		private readonly departmentDataLoader: DepartmentDataLoader,
		private readonly customerDataLoader: CustomerDataLoader,
		private readonly userExtDataLoader: UserExtDataLoader,
		private readonly partnerOutputMapper: PartnerOutputMapper,
		private readonly departmentOutputMapper: DepartmentOutputMapper,
		private readonly accountBaseOutputMapper: AccountBaseOutputMapper,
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
		const fields = await this.userService.findMany(filter);
		return fields.map(f => this.userOutputMapper.fieldsToOutput(f));
	}

	@Query(() => UserOutput, { nullable: true })
	async user(@Args('id', { type: () => Int }) id: number): Promise<UserOutput | null> {
		const fields = await this.userService.findOne(id);
		return fields ? this.userOutputMapper.fieldsToOutput(fields) : null;
	}

	@ResolveField(() => DepartmentOutput, { nullable: true })
	async department(@Parent() user: UserFieldsType): Promise<DepartmentOutput | null> {
		const departmentId = user.departmentId;
		if (!departmentId) {
			return null;
		}
		const departmentEntity = await this.departmentDataLoader.department().load(departmentId);
		return departmentEntity
			? this.departmentOutputMapper.entityToOutput(departmentEntity)
			: null;
	}

	@ResolveField(() => PartnerOutput, { nullable: true })
	async partner(@Parent() user: UserFieldsType): Promise<PartnerOutput | null> {
		const partnerId = user.partnerId;
		if (!partnerId) {
			return null;
		}
		const partnerEntity = await this.partnerDataLoader.partner().load(partnerId);
		return partnerEntity ? this.partnerOutputMapper.entityToOutput(partnerEntity) : null;
	}

	@ResolveField(() => AccountBase, { nullable: true })
	async customer(@Parent() user: UserFieldsType): Promise<AccountBase | null> {
		const customerId = user.customerId;
		if (!customerId) {
			return null;
		}
		const customerEntity = await this.customerDataLoader.customer().load(customerId);
		return customerEntity ? this.accountBaseOutputMapper.entityToOutput(customerEntity) : null;
	}

	@ResolveField(() => [UserExtOutput], { nullable: true })
	async userExts(@Parent() user: UserFieldsType): Promise<UserExtOutput[]> {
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
