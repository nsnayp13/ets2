import { Query, Resolver, Args, ID, Mutation, ResolveField, Parent, Int } from '@nestjs/graphql';
import {
	BonusPersonRepository,
	BonusPersonService,
	BonusPersonBrandRateEntity,
	BonusPersonDepartmentEntity,
	BonusPersonRewardEntity,
	BonusRewardTypeEntity,
	BonusPersonEntity,
	ContactEntity,
	ContactPhoneEntity,
	UserEntity,
} from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
import { Collection } from '@mikro-orm/core';
import { OzonOutput } from './model/ozon.output';
import { OzonBonusHistoryOutput } from './model/ozon-bonus-history.output';
import { OzonFilterInput } from './model/ozon-filter.input';
import { OzonCreateInput } from './model/ozon-create.input';
import { OzonUpdateInput } from './model/ozon-update.input';
import { OzonOutputMapper } from './mappers/ozon-output.mapper';
import { OzonBrandRateOutput } from './model/ozon-brand-rate.output';
import { OzonBrandRateUpdateInput } from './model/ozon-brand-rate-update.input';
import { OzonBrandRateOutputMapper } from './mappers/ozon-brand-rate-output.mapper';
import { OzonDepartmentOutput } from './model/ozon-department.output';
import { OzonDepartmentUpdateInput } from './model/ozon-department-update.input';
import { OzonDepartmentOutputMapper } from './mappers/ozon-department-output.mapper';
import { ContactOutput } from '../contact/model/contact.output';
import { ContactOutputMapper } from '../contact/mappers/contact-output.mapper';
import { ContactPhoneOutput } from '../contact/model/contact-phone.output';
import { ContactPhoneOutputMapper } from '../contact/mappers/contact-phone-output.mapper';
import { FKDataLoader } from '../loaders/universal.loader';
import { UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../guards/auth.guard';
import { NotFoundException } from '@nestjs/common';
import { ContactPhonesDataLoader } from '../contact/loaders/contact-phones.loader';
import { OzonBrandRateDataLoader } from './loaders/ozon-brand-rate.loader';
import { OzonDepartmentDataLoader } from './loaders/ozon-department.loader';

@Resolver(() => OzonOutput)
@UseGuards(AuthGuard)
export class OzonResolver {
	constructor(
		private readonly bonusPersonRepository: BonusPersonRepository,
		private readonly bonusPersonService: BonusPersonService,
		private readonly ozonOutputMapper: OzonOutputMapper,
		private readonly ozonBrandRateOutputMapper: OzonBrandRateOutputMapper,
		private readonly ozonDepartmentOutputMapper: OzonDepartmentOutputMapper,
		private readonly contactOutputMapper: ContactOutputMapper,
		private readonly contactPhoneOutputMapper: ContactPhoneOutputMapper,
		private readonly fkDataLoader: FKDataLoader,
		private readonly contactPhonesDataLoader: ContactPhonesDataLoader,
		private readonly ozonBrandRateDataLoader: OzonBrandRateDataLoader,
		private readonly ozonDepartmentDataLoader: OzonDepartmentDataLoader,
		private readonly em: EntityManager,
	) {}

	@Query(() => [OzonOutput], {
		name: 'ozons',
		description: 'Получение списка бонусных лиц (Ozon) с фильтрацией',
	})
	async ozons(
		@Args('filter', { type: () => OzonFilterInput, nullable: true })
		filter?: OzonFilterInput,
	): Promise<OzonOutput[]> {
		const entities = await this.bonusPersonRepository.filter(filter ?? {});
		// Популируем связи для mapper'а (contactPerson и phone нужны для ID)
		if (entities.length > 0) {
			await this.em.populate(entities, ['contactPerson', 'phone']);
		}
		return entities.map(entity => this.ozonOutputMapper.entityToOutput(entity));
	}

	@Query(() => OzonOutput, { nullable: true })
	async ozon(@Args('id', { type: () => Int }) id: number): Promise<OzonOutput | null> {
		return (await this.ozons({ ids: [id] }))[0] || null;
	}

	@Mutation(() => OzonOutput)
	async createOzon(@Args('input') input: OzonCreateInput): Promise<OzonOutput> {
		// Преобразуем GraphQL Input в тип для сервиса
		const createData = {
			contactPersonId: input.contactPersonId,
			phoneId: input.phoneId,
			approved: input.approved,
			brandRates: input.brandRates?.map(br => ({
				id: br.id,
				brandId: br.brandId,
				rate: br.rate,
			})),
			departmentIds: input.departmentIds,
		};

		const entity = await this.bonusPersonService.create(createData);

		// Популируем связи для mapper'а (contactPerson и phone нужны для ID)
		await this.em.populate(entity, ['contactPerson', 'phone']);

		return this.ozonOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => OzonOutput)
	async updateOzon(@Args('input') input: OzonUpdateInput): Promise<OzonOutput> {
		// Преобразуем GraphQL Input в тип для сервиса
		const updateData = {
			id: input.id,
			contactPersonId: input.contactPersonId,
			phoneId: input.phoneId,
			approved: input.approved,
			brandRates: input.brandRates?.map(br => ({
				id: br.id,
				brandId: br.brandId,
				rate: br.rate,
			})),
			departmentIds: input.departmentIds,
		};

		const entity = await this.bonusPersonService.update(updateData.id, updateData);

		// Популируем связи для mapper'а (contactPerson и phone нужны для ID)
		await this.em.populate(entity, ['contactPerson', 'phone']);

		return this.ozonOutputMapper.entityToOutput(entity);
	}

	@Mutation(() => Boolean)
	async deleteOzon(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
		return this.bonusPersonService.delete(id);
	}

	@ResolveField(() => ContactOutput, { nullable: true })
	async contactPerson(@Parent() ozon: OzonOutput): Promise<ContactOutput | null> {
		const contactPersonId = ozon.contactPersonId;
		if (!contactPersonId) {
			return null;
		}
		const contactEntity = await this.fkDataLoader.create(ContactEntity).load(contactPersonId);
		if (!contactEntity) {
			return null;
		}
		// Загружаем телефоны через DataLoader для батчинга
		const phones = await this.contactPhonesDataLoader
			.phonesByContactPerson()
			.load(contactPersonId);
		// Присваиваем телефоны контакту как Collection для mapper'а
		contactEntity.phones = new Collection<ContactPhoneEntity>(contactEntity, phones);
		return this.contactOutputMapper.entityToOutput(contactEntity);
	}

	@ResolveField(() => ContactPhoneOutput, { nullable: true })
	async phone(@Parent() ozon: OzonOutput): Promise<ContactPhoneOutput | null> {
		const phoneId = ozon.phoneId;
		if (!phoneId) {
			return null;
		}
		const phoneEntity = await this.fkDataLoader.create(ContactPhoneEntity).load(phoneId);
		return phoneEntity ? this.contactPhoneOutputMapper.entityToOutput(phoneEntity) : null;
	}

	@ResolveField(() => [OzonBrandRateOutput], { nullable: true })
	async brandRates(@Parent() ozon: OzonOutput): Promise<OzonBrandRateOutput[]> {
		const brandRateEntities = await this.ozonBrandRateDataLoader
			.brandRatesByBonusPerson()
			.load(ozon.id);
		return brandRateEntities.map(entity =>
			this.ozonBrandRateOutputMapper.entityToOutput(entity),
		);
	}

	@ResolveField(() => [OzonDepartmentOutput], { nullable: true })
	async departments(@Parent() ozon: OzonOutput): Promise<OzonDepartmentOutput[]> {
		const departmentEntities = await this.ozonDepartmentDataLoader
			.departmentsByBonusPerson()
			.load(ozon.id);
		return departmentEntities.map(entity =>
			this.ozonDepartmentOutputMapper.entityToOutput(entity, ozon.id),
		);
	}

	@ResolveField(() => [OzonBonusHistoryOutput], {
		nullable: 'items',
		description: 'История бонусных операций по участнику (bonus_person_reward)',
	})
	async bonusHistory(@Parent() ozon: OzonOutput): Promise<OzonBonusHistoryOutput[]> {
		const rewards = await this.em.find(
			BonusPersonRewardEntity,
			{ bonusPerson: ozon.id },
			{
				populate: ['user', 'type'],
				orderBy: { dateCreate: 'DESC' },
			},
		);

		return rewards.map(reward => {
			const user = reward.user as UserEntity | undefined;
			const type = reward.type as BonusRewardTypeEntity | undefined;

			const userParts = [
				user?.lastName ?? null,
				user?.name ?? null,
				user?.secondName ?? null,
			].filter((p): p is string => !!p && p.trim().length > 0);

			return {
				id: reward.id,
				title: reward.title,
				userName: userParts.length > 0 ? userParts.join(' ') : null,
				type: type?.title ?? null,
				subtype: reward.realization ? 'Реализация' : null,
				date: reward.dateCreate,
				points: reward.value,
			};
		});
	}

	@Mutation(() => OzonBonusHistoryOutput, {
		description: 'Создать ручную бонусную операцию для участника (bonus_person_reward)',
	})
	async createOzonBonus(
		@Args('bonusPersonId', { type: () => Int }) bonusPersonId: number,
		@Args('points', { type: () => Int }) points: number,
		@Args('reason') reason: string,
		@Args('notifyBySms', { type: () => Boolean, nullable: true }) _notifyBySms?: boolean,
	): Promise<OzonBonusHistoryOutput> {
		const bonusPerson = await this.em.findOne(BonusPersonEntity, bonusPersonId);
		if (!bonusPerson) {
			throw new NotFoundException(`BonusPerson with ID ${bonusPersonId} not found`);
		}

		// Для ручных операций используем тип с title = "Ручное начисление"
		let rewardType = await this.em.findOne(BonusRewardTypeEntity, {
			title: 'Ручное начисление',
		});
		// Если такого типа ещё нет — создаём его один раз
		if (!rewardType) {
			rewardType = this.em.create(BonusRewardTypeEntity, {
				title: 'Ручное начисление',
			});
			await this.em.persistAndFlush(rewardType);
		}

		const reward = this.em.create(BonusPersonRewardEntity, {
			bonusPerson,
			value: points,
			type: rewardType,
			title: reason || 'Пополнение баллов',
			description: reason || null,
			// user и realization оставляем пустыми – это ручная операция
		});

		await this.em.persistAndFlush(reward);
		await this.em.populate(reward, ['user', 'type']);

		const user = reward.user as UserEntity | undefined;
		const type = reward.type as BonusRewardTypeEntity | undefined;

		const userParts = [
			user?.lastName ?? null,
			user?.name ?? null,
			user?.secondName ?? null,
		].filter((p): p is string => !!p && p.trim().length > 0);

		return {
			id: reward.id,
			title: reward.title,
			userName: userParts.length > 0 ? userParts.join(' ') : null,
			type: type?.title ?? null,
			subtype: reward.realization ? 'Реализация' : null,
			date: reward.dateCreate,
			points: reward.value,
		};
	}

	@Mutation(() => OzonBrandRateOutput)
	async updateOzonBrandRate(
		@Args('input') input: OzonBrandRateUpdateInput,
	): Promise<OzonBrandRateOutput> {
		const brandRate = await this.bonusPersonService.updateBrandRate({
			id: input.id,
			rate: input.rate,
		});
		return this.ozonBrandRateOutputMapper.entityToOutput(brandRate);
	}

	@Mutation(() => Boolean)
	async deleteOzonBrandRate(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
		const brandRate = await this.em.findOne(BonusPersonBrandRateEntity, id);
		if (!brandRate) {
			throw new NotFoundException(`BrandRate with ID ${id} not found`);
		}

		await this.em.removeAndFlush(brandRate);
		return true;
	}

	@Mutation(() => OzonDepartmentOutput)
	async updateOzonDepartment(
		@Args('input') input: OzonDepartmentUpdateInput,
	): Promise<OzonDepartmentOutput> {
		const ozonDepartment = await this.bonusPersonService.updateDepartment({
			id: input.id,
			departmentId: input.departmentId,
		});
		return this.ozonDepartmentOutputMapper.entityToOutput(ozonDepartment);
	}

	@Mutation(() => Boolean)
	async deleteOzonDepartment(@Args('id', { type: () => ID }) id: string): Promise<boolean> {
		const ozonDepartment = await this.em.findOne(BonusPersonDepartmentEntity, id);
		if (!ozonDepartment) {
			throw new NotFoundException(`OzonDepartment with ID ${id} not found`);
		}

		await this.em.removeAndFlush(ozonDepartment);
		return true;
	}
}
