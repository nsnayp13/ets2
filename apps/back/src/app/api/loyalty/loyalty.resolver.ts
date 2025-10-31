import { Resolver, Query, Args } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import {
	LoyaltyService,
	AccountEntity,
	LoyaltyProductEntity,
	DepartmentMapEntity,
	DepartmentEntity,
} from '@ets/service';
import { LoyaltyReportStatDto } from './dto/loyalty-report-stat.dto';
import { LoyaltyOrderStatDto } from './dto/loyalty-order-stat.dto';
import { AuthGuard } from '../../guards/auth.guard';
import { AccountCtx } from '../../decorators/context.decorator';
import { LoyaltyProductOutput } from './model/loyalty-product.output';
import { LoyaltyProductOutputMapper } from './mappers/loyalty-product-output.mapper';

@Resolver(() => LoyaltyReportStatDto)
@UseGuards(AuthGuard)
export class LoyaltyResolver {
	constructor(
		private readonly loyaltyService: LoyaltyService,
		private readonly em: EntityManager,
		private readonly loyaltyProductOutputMapper: LoyaltyProductOutputMapper,
	) {}

	@Query(() => [LoyaltyReportStatDto])
	async loyaltyReportStat(
		@AccountCtx() _account: AccountEntity,
	): Promise<LoyaltyReportStatDto[]> {
		return await this.loyaltyService.getReportStat();
	}

	@Query(() => [LoyaltyOrderStatDto])
	async loyaltyReportOrderStat(
		@AccountCtx() _account: AccountEntity,
		@Args('period', { type: () => [String], nullable: true }) period?: [string, string],
	): Promise<LoyaltyOrderStatDto[]> {
		if (!period || !Array.isArray(period) || period.length !== 2 || !period[0] || !period[1]) {
			throw new Error('Период должен быть массивом из двух дат!');
		}
		const periodFilter = {
			period: [new Date(period[0]), new Date(period[1])] as [Date, Date],
		};
		return await this.loyaltyService.loyaltyReportOrderStat(periodFilter);
	}

	@Query(() => [LoyaltyProductOutput])
	async loyaltyProductsAccountCtx(
		@AccountCtx() account: AccountEntity,
	): Promise<LoyaltyProductOutput[]> {
		// Популируем account с client и department

		if (!account?.client?.department) {
			throw new Error('no department customer found');
		}

		const client = account.client;
		const department = client.department;

		// Получаем Москву (id = 1)
		const moscowDepartment = await this.em.findOne(DepartmentEntity, { id: 1 });

		// Получаем список департаментов: если есть warehouseCode, то все департаменты с таким же warehouseCode + Москва
		let departments: DepartmentEntity[] = [];
		if (department.warehouseCode) {
			const departmentsByWarehouse = await this.em.find(DepartmentEntity, {
				warehouseCode: department.warehouseCode,
			});
			departments = [...departmentsByWarehouse];
		} else {
			departments = [department];
		}

		// Добавляем Москву в список департаментов
		if (moscowDepartment) {
			departments.push(moscowDepartment);
		}

		const departmentIds = departments.map(d => d.id);

		// Загружаем карту департаментов для вычисления сроков доставки
		const departmentMap = await this.em.find(
			DepartmentMapEntity,
			{},
			{ populate: ['from', 'to'] },
		);

		const srokFromMoscow = departmentMap.find(
			d => d.from.id === 1 && d.to.id === department.id,
		)?.srok;

		// Загружаем продукты лояльности со всеми связями через populate
		// Фильтруем по enabled = true (как в старой логике)
		const products = await this.em
			.createQueryBuilder(LoyaltyProductEntity)
			.leftJoinAndSelect('images', 'images')
			.leftJoinAndSelect('loyaltyProductParams', 'loyaltyProductParams')
			.leftJoinAndSelect('loyaltyProductParams.product', 'product')
			.leftJoinAndSelect('product.loyaltyOffers', 'offers')
			.leftJoinAndSelect('offers.department', 'department')
			.leftJoinAndSelect('product.brand', 'brand')
			.where({ enabled: true })
			.orderBy({ selfmade: 'DESC', price: 'DESC' })
			.getResult();

		// Преобразуем Entity в Output через маппер
		return products.map(product =>
			this.loyaltyProductOutputMapper.entityToOutput(
				product,
				srokFromMoscow,
				department.id,
				departmentIds,
			),
		);
	}
}
