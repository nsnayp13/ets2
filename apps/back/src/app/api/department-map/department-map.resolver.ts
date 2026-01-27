import { Query, Resolver, Args, Mutation } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { DepartmentMapRepository, DepartmentMapFilterType, DepartmentService } from '@ets/service';
import { AuthGuard } from '../../guards/auth.guard';
import { DepartmentMapOutput } from './model/department-map.output';
import { DepartmentMapFilterInput } from './model/department-map-filter.input';
import { DepartmentMapSaveDirectionsInput } from './model/department-map-save-directions.input';
import { DepartmentMapOutputMapper } from './mappers/department-map-output.mapper';

/**
 * DepartmentMap Resolver - Резолвер для работы с DepartmentMap
 *
 * @description GraphQL резолвер для управления DepartmentMap. Следует архитектурным принципам:
 * - Output модель не содержит связей, только простые данные
 * - ResolveField всегда Parent имеет тип основной модели Output
 * - ResolveField всегда запрашивает даталоадер, который ищет entity, и обязательно мапит их в другой Output
 * - Все функции должны быть типизированы
 * - Все Input должны иметь валидаторы и иметь соответствующий тип в lib/service
 */
@Resolver(() => DepartmentMapOutput)
@UseGuards(AuthGuard)
export class DepartmentMapResolver {
	constructor(
		private readonly departmentMapRepo: DepartmentMapRepository,
		private readonly departmentService: DepartmentService,
		private readonly departmentMapOutputMapper: DepartmentMapOutputMapper,
		private readonly em: EntityManager,
	) {}

	/**
	 * Получение списка DepartmentMap с фильтрацией
	 *
	 * @param filter - Опциональный фильтр типа DepartmentMapFilterInput
	 * @returns Promise<DepartmentMapOutput[]> - Массив Output моделей
	 */
	@Query(() => [DepartmentMapOutput])
	async departmentMaps(
		@Args('filter', { nullable: true }) filter?: DepartmentMapFilterInput,
	): Promise<DepartmentMapOutput[]> {
		const filterType: DepartmentMapFilterType = filter || {};
		const entities = await this.departmentMapRepo.filter(filterType);

		// Популируем связи для маппинга
		await this.em.populate(entities, ['from', 'to']);

		return entities.map(entity => this.departmentMapOutputMapper.entityToOutput(entity));
	}

	/**
	 * Сохранение направлений от одного DepartmentFrom ко всем остальным
	 *
	 * @param input - Входные данные с fromId и массивом directions
	 * @returns Promise<DepartmentMapOutput[]> - Массив сохраненных Output моделей
	 */
	@Mutation(() => [DepartmentMapOutput])
	async saveDepartmentMapDirections(
		@Args('input') input: DepartmentMapSaveDirectionsInput,
	): Promise<DepartmentMapOutput[]> {
		const entities = await this.departmentService.saveDirections(input);
		return entities.map(entity => this.departmentMapOutputMapper.entityToOutput(entity));
	}
}
