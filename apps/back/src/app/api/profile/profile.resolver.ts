import { Query, Resolver } from '@nestjs/graphql';
import { RightsService, UserEntity, AccountEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { NotFoundException, UseGuards } from '@nestjs/common';
import { AccountCtx } from '../../decorators/context.decorator';
import { AuthGuard } from '../../guards/auth.guard';
import { ComponentRightModel } from '../rights/model/component-right.model';
import { ProfileModel, RoleFront } from './model/profile.model';

@Resolver()
@UseGuards(AuthGuard)
export class ProfileResolver {
	constructor(
		private readonly em: EntityManager,
		private readonly rightsService: RightsService,
	) {}

	@Query(() => ProfileModel)
	async profile(@AccountCtx() account: AccountEntity): Promise<ProfileModel> {
		const accountEntity = await this.em.getRepository(AccountEntity).findOne(account.id);
		if (!accountEntity) {
			throw new NotFoundException(`Account with id ${account.id} not found`);
		}
		const user = await this.em.getRepository(UserEntity).findOne({ account: account.id });

		const profile: ProfileModel = {
			accountId: account.id,
			email: account.email,
			role: user ? RoleFront.MANAGER : RoleFront.CLIENT,
			userId: user?.id ?? null,
			componentRights: [],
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
