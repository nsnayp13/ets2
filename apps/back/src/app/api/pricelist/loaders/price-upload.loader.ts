import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { PriceListUploadEntity } from '@ets/service';
import { EntityManager } from '@mikro-orm/postgresql';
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

@Injectable()
export class PriceListUploadDataLoader {
	private lastUploadLoader: DataLoader<LastUploadKey, PriceListUploadEntity | null>;
	private uploadsLoader: DataLoader<UploadsKey, PriceListUploadEntity[]>;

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
	}

	lastUpload() {
		return this.lastUploadLoader;
	}

	uploads() {
		return this.uploadsLoader;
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
}
