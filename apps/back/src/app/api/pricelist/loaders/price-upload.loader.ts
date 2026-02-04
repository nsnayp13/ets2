import { Injectable, Scope } from '@nestjs/common';
import DataLoader from 'dataloader';
import { OfferEntity, PriceListUploadEntity, ItemEntity } from '@ets/service';
import { EntityManager, raw } from '@mikro-orm/postgresql';
import { PriceListUploadFilterInput } from '../../price-list-upload/price-list-upload-filter.input';

// Тип для составного ключа DataLoader
type LastUploadKey = {
	priceListId: number;
	filter?: PriceListUploadFilterInput | null;
};

type UploadsKey = {
	priceListId: number;
	filter?: PriceListUploadFilterInput | null;
};

type OffersCountKey = {
	priceListId: number;
};

type OrderSumKey = {
	priceListId: number;
};

@Injectable({ scope: Scope.REQUEST })
export class PriceListUploadDataLoader {
	private lastUploadLoader: DataLoader<LastUploadKey, PriceListUploadEntity | null>;
	private uploadsLoader: DataLoader<UploadsKey, PriceListUploadEntity[]>;
	private offersCountLoader: DataLoader<OffersCountKey, number>;
	private orderSumLoader: DataLoader<OrderSumKey, string>;

	constructor(private em: EntityManager) {
		// Создаем лоадеры один раз в конструкторе
		this.lastUploadLoader = new DataLoader<LastUploadKey, PriceListUploadEntity | null>(
			async (keys: LastUploadKey[]) => {
				// Извлекаем все priceListIds
				const priceListIds = keys.map(key => key.priceListId);

				// Берем фильтр из первого ключа (все фильтры одинаковые для одного DataLoader)
				const filter = keys[0]?.filter;

				// Выполняем один SQL-запрос с фильтром
				const uploads = await this.getLastUploadsWithFilter(priceListIds, filter);

				// Возвращаем результаты в том же порядке, что и входные ключи
				return keys.map(key => uploads.get(key.priceListId) || null);
			},
		);

		this.uploadsLoader = new DataLoader<UploadsKey, PriceListUploadEntity[]>(
			async (keys: UploadsKey[]) => {
				// Извлекаем все priceListIds
				const priceListIds = keys.map(key => key.priceListId);

				// Берем фильтр из первого ключа (все фильтры одинаковые для одного DataLoader)
				const filter = keys[0]?.filter;

				// Выполняем один SQL-запрос с фильтром
				const uploads = await this.getUploadsWithFilter(priceListIds, filter);

				// Возвращаем результаты в том же порядке, что и входные ключи
				return keys.map(key => uploads.get(key.priceListId) || []);
			},
		);

		this.offersCountLoader = new DataLoader<OffersCountKey, number>(
			async (keys: OffersCountKey[]) => {
				// Извлекаем все priceListIds
				const priceListIds = keys.map(key => key.priceListId);
				const counts = await this.getOfferCount(priceListIds);

				return keys.map(key => counts.get(key.priceListId) || 0);
			},
		);

		this.orderSumLoader = new DataLoader<OrderSumKey, string>(async (keys: OrderSumKey[]) => {
			// Извлекаем все priceListIds
			const priceListIds = keys.map(key => key.priceListId);
			const sums = await this.getOrderSum(priceListIds);

			return keys.map(key => sums.get(key.priceListId) || '0');
		});
	}

	lastUpload() {
		return this.lastUploadLoader;
	}

	uploads() {
		return this.uploadsLoader;
	}

	offersCount() {
		return this.offersCountLoader;
	}

	orderSum() {
		return this.orderSumLoader;
	}

	/**
	 * Получает последние загрузки с применением фильтра
	 */
	private async getLastUploadsWithFilter(
		priceListIds: number[],
		filter?: PriceListUploadFilterInput | null,
	): Promise<Map<number, PriceListUploadEntity | null>> {
		const qb = this.em.createQueryBuilder(PriceListUploadEntity, 'upload');

		// Базовое условие
		qb.where('upload.pricelist_id IN (?)', [priceListIds]);

		// Применяем фильтры к основному запросу
		if (filter?.priceListId !== undefined) {
			qb.andWhere('upload.pricelist_id = ?', [filter.priceListId]);
		}

		if (filter?.status !== undefined) {
			qb.andWhere('upload.status = ?', [filter.status]);
		}

		// Выбираем последние из отфильтрованных результатов
		// Строим подзапрос с учетом фильтра по статусу
		if (filter?.status !== undefined) {
			qb.andWhere(
				'upload.id = (SELECT MAX(u2.id) FROM price_list_upload u2 WHERE u2.pricelist_id = upload.pricelist_id AND u2.status = ?)',
				[filter.status],
			);
		} else {
			qb.andWhere(
				'upload.id = (SELECT MAX(u2.id) FROM price_list_upload u2 WHERE u2.pricelist_id = upload.pricelist_id)',
			);
		}

		const uploads = (await qb.getResult()) as PriceListUploadEntity[];

		// Создаем мапу для быстрого поиска
		const uploadMap = new Map<number, PriceListUploadEntity | null>();
		uploads.forEach(upload => {
			uploadMap.set(upload.pricelist.id, upload);
		});

		// Добавляем null для priceListIds, для которых нет результатов
		priceListIds.forEach(id => {
			if (!uploadMap.has(id)) {
				uploadMap.set(id, null);
			}
		});

		return uploadMap;
	}

	/**
	 * Получает все загрузки с применением фильтра
	 */
	private async getUploadsWithFilter(
		priceListIds: number[],
		filter?: PriceListUploadFilterInput | null,
	): Promise<Map<number, PriceListUploadEntity[]>> {
		const whereConditions: any = { pricelist: { $in: priceListIds } };

		// Применяем фильтры
		if (filter?.priceListId !== undefined) {
			whereConditions.pricelist = { $in: [filter.priceListId] };
		}

		if (filter?.status !== undefined) {
			whereConditions.status = filter.status;
		}

		const uploads = await this.em.getRepository(PriceListUploadEntity).find(whereConditions, {
			orderBy: { id: 'DESC' },
		});

		// Группируем по pricelist.id и возвращаем все загрузки для каждого
		const uploadMap = new Map<number, PriceListUploadEntity[]>();
		uploads.forEach(upload => {
			const pricelistId = upload.pricelist.id;
			if (!uploadMap.has(pricelistId)) {
				uploadMap.set(pricelistId, []);
			}
			uploadMap.get(pricelistId).push(upload);
		});

		// Добавляем пустые массивы для priceListIds, для которых нет результатов
		priceListIds.forEach(id => {
			if (!uploadMap.has(id)) {
				uploadMap.set(id, []);
			}
		});

		return uploadMap;
	}

	/**
	 * Получает количество офферов для каждого прайслиста
	 */
	private async getOfferCount(priceListIds: number[]): Promise<Map<number, number>> {
		// Используем QueryBuilder для группировки по priceList
		const qb = this.em.createQueryBuilder(OfferEntity, 'offer');

		qb.select(['priceList', raw('COUNT(*) as count')])
			.where({
				priceList: { $in: priceListIds },
				isActual: true,
				price: { $gte: 0 },
				rest: { $gte: 0 },
			})
			.groupBy(['priceList']);
		const results = (await qb.execute()) as Array<{
			priceList: number;
			count: number;
		}>;

		// Создаем мапу для быстрого поиска
		const countMap = new Map<number, number>();
		results.forEach(result => {
			countMap.set(Number(result.priceList), Number(result.count));
		});

		// Добавляем 0 для priceListIds, для которых нет результатов
		priceListIds.forEach(id => {
			if (!countMap.has(id)) {
				countMap.set(id, 0);
			}
		});

		return countMap;
	}

	/**
	 * Получает сумму заказов для каждого прайслиста
	 */
	private async getOrderSum(priceListIds: number[]): Promise<Map<number, string>> {
		// Используем QueryBuilder для группировки по priceList
		const qb = this.em.createQueryBuilder(ItemEntity, 'item');
		const date = new Date();
		date.setFullYear(date.getFullYear() - 1);

		qb.select(['offer.price_id as priceList', raw('ROUND(SUM(item.price * item.qty)) as sum')])
			.leftJoin('item.offer', 'offer')
			.leftJoin('item.order', 'order')
			.where({
				'offer.price_id': { $in: priceListIds },
				'item.order': { $ne: null }, // Только заказы, не корзины
				order: { dateCreate: { $gte: date } },
			})
			.groupBy(['offer.price_id']);

		const results = (await qb.execute()) as Array<{
			priceList: number;
			sum: string;
		}>;

		// Создаем мапу для быстрого поиска
		const sumMap = new Map<number, string>();
		results.forEach(result => {
			sumMap.set(Number(result.priceList), result.sum);
		});

		// Добавляем 0 для priceListIds, для которых нет результатов
		priceListIds.forEach(id => {
			if (!sumMap.has(id)) {
				sumMap.set(id, '0');
			}
		});

		return sumMap;
	}
}
