import { Injectable } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { UserTableFilterEntity } from './user-table-filter.entity';
import { UserTableFilterFields, UserTableFilterFilterType } from './user-table-filter.types';
import { UserEntity } from '../user/user.entity';
import { Period } from '@ets/types/period';

@Injectable()
export class UserTableFilterService {
	constructor(private readonly em: EntityManager) {}

	/**
	 * Получить все состояния таблиц по фильтру
	 */
	async findAll(filter: UserTableFilterFilterType): Promise<UserTableFilterFields[]> {
		const qb = this.em.createQueryBuilder(UserTableFilterEntity, 'utf');

		if (filter.tableName) {
			qb.andWhere({ tableName: filter.tableName });
		}

		if (filter.userId !== undefined) {
			qb.andWhere({ user: filter.userId });
		}

		if (filter.shared !== undefined) {
			qb.andWhere({ shared: filter.shared });
		}

		// Получаем либо свои состояния, либо общие
		if (filter.userId) {
			qb.andWhere({
				$or: [{ user: filter.userId }, { shared: true }],
			});
		}

		qb.orderBy({ dateCreate: 'DESC' });

		const entities = await qb.getResult();
		return entities.map(entity => this.entityToFields(entity));
	}

	/**
	 * Создать новое состояние таблицы
	 */
	async create(
		data: {
			tableName: string;
			name: string;
			filter: string;
			dateSuggestType?: Period;
			shared?: boolean;
		},
		userId: number,
	): Promise<UserTableFilterFields> {
		const entity = new UserTableFilterEntity();
		entity.tableName = data.tableName;
		entity.name = data.name;
		entity.filter = data.filter;
		entity.dateSuggestType = data.dateSuggestType ? data.dateSuggestType.toString() : undefined;
		entity.shared = data.shared || false;
		entity.user = this.em.getReference(UserEntity, userId);
		entity.dateCreate = new Date();

		await this.em.persistAndFlush(entity);
		return this.entityToFields(entity);
	}

	/**
	 * Удалить состояние таблицы
	 */
	async delete(id: number, userId: number): Promise<boolean> {
		const entity = await this.em.findOne(UserTableFilterEntity, {
			id,
			$or: [
				{ user: userId }, // Свое состояние
				{ shared: true }, // Или общее (может удалить любой)
			],
		});

		if (!entity) {
			return false;
		}

		await this.em.removeAndFlush(entity);
		return true;
	}

	/**
	 * Преобразование Entity в Fields
	 */
	private entityToFields(entity: UserTableFilterEntity): UserTableFilterFields {
		return {
			id: entity.id,
			dateCreate: entity.dateCreate,
			tableName: entity.tableName,
			name: entity.name,
			dateSuggestType: entity.dateSuggestType ? (entity.dateSuggestType as Period) : null,
			filter: entity.filter,
			shared: entity.shared,
			userId: entity.user.id,
		};
	}
}
