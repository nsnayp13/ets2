import { Context, Query, Resolver } from '@nestjs/graphql';
import { CreateRequestContext } from '@mikro-orm/core';
import { RightsService } from '../rights/rights.service';
import { ProfileModel, RoleFront } from './profile.model';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserEntity } from '../user/user.entity';
import { ComponentRightModel } from '../rights/component-right.model';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountEntity } from '../account/account.entity';

@Resolver()
@UseGuards(AuthGuard)
export class ProfileResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly rightsService: RightsService,
	) {}

	@Query(() => ProfileModel)
	@CreateRequestContext()
	async profile(
		@Context() ctx: { req: { user: { email: string; id: number } } },
	): Promise<ProfileModel> {
		const account = await this.em.getRepository(AccountEntity).findOne(ctx.req.user.id);
		if (!account) {
			throw new NotFoundException(`Account with id ${ctx.req.user.id} not found`);
		}
		const user = await this.em.getRepository(UserEntity).findOne({ customerId: account.id });

		const profile: ProfileModel = {
			accountId: account.id,
			email: account.email,
			role: user ? RoleFront.MANAGER : RoleFront.CLIENT,
		};

		if (user) {
			const components = await this.rightsService.getComponentsByUser(user);
			profile.componentRights = components.map<ComponentRightModel>(c => ({
				id: c.id,
				name: c.name,
			}));
		}

		return profile;
	}
}
