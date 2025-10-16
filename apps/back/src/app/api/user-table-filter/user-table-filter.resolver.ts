import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UserTableFilterService } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { UserCtx } from '../../decorators/context.decorator';
import { UserEntity } from '@ets/service';
import { UserTableFilterOutput } from './model/user-table-filter.output';
import { UserTableFilterCreateInput } from './model/user-table-filter-create.input';
import { UserTableFilterFilterInput } from './model/user-table-filter-filter.input';

@Resolver(() => UserTableFilterOutput)
@UseGuards(AuthGuard)
export class UserTableFilterResolver {
	constructor(private readonly userTableFilterService: UserTableFilterService) {}

	@Query(() => [UserTableFilterOutput])
	async tableStates(
		@Args('filter') filter: UserTableFilterFilterInput,
		@UserCtx() user: UserEntity,
	): Promise<UserTableFilterOutput[]> {
		const states = await this.userTableFilterService.findAll({
			...filter,
			userId: user.id,
		});

		return states.map(state => ({
			id: state.id,
			dateCreate: state.dateCreate,
			tableName: state.tableName,
			name: state.name,
			dateSuggestType: state.dateSuggestType,
			dxState: state.filter, // Возвращаем JSON строку как есть
			shared: state.shared,
			userId: state.userId,
		}));
	}

	@Mutation(() => UserTableFilterOutput)
	async saveTableState(
		@Args('input') input: UserTableFilterCreateInput,
		@UserCtx() user: UserEntity,
	): Promise<UserTableFilterOutput> {
		const state = await this.userTableFilterService.create(
			{
				tableName: input.tableName,
				name: input.name,
				filter: input.dxState, // Сохраняем строку как есть
				dateSuggestType: input.dateSuggestType,
				shared: input.shared || false,
			},
			user.id,
		);

		return {
			id: state.id,
			dateCreate: state.dateCreate,
			tableName: state.tableName,
			name: state.name,
			dateSuggestType: state.dateSuggestType,
			dxState: state.filter, // Возвращаем строку как есть
			shared: state.shared,
			userId: state.userId,
		};
	}

	@Mutation(() => Boolean)
	async deleteTableState(
		@Args('id', { type: () => Int }) id: number,
		@UserCtx() user: UserEntity,
	): Promise<boolean> {
		return this.userTableFilterService.delete(id, user.id);
	}
}
