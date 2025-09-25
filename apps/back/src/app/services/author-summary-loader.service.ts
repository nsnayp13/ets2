import { Injectable } from '@nestjs/common';
import DataLoader from 'dataloader';
import { RealizationService } from '@ets/service';
import { GroupBy } from '../enums/group-by.enum';
import { RealizationSummaryFilterDto } from '../api/orders/dto/realization-summary-filter.dto';
import { SaleSummary } from '../api/realization/model/realization-filter.output';

@Injectable()
export class AuthorSummaryLoaderService {
	private authorSummaryLoader: DataLoader<string, SaleSummary[]>;

	constructor(private readonly realizationService: RealizationService) {
		this.authorSummaryLoader = new DataLoader(async (cacheKeys: string[]) => {
			// Парсим ключи кэша
			const parsedKeys = cacheKeys.map(key => JSON.parse(key));

			// Собираем все authorIds и фильтры
			const authorIds = parsedKeys.map(key => key.authorId);
			const filters = parsedKeys[0].filters; // Берем фильтры из первого ключа (они одинаковые)

			// Добавляем AUTHOR к группировке, если его там нет
			const finalGroupBy = filters.groupBy?.includes(GroupBy.AUTHOR)
				? filters.groupBy
				: [GroupBy.AUTHOR, ...(filters.groupBy || [])];

			// Вызываем summary один раз для всех авторов
			const summary = await this.realizationService.summary({
				...filters,
				groupBy: finalGroupBy,
				authorIds, // Передаем массив ID авторов
			});

			// Группируем результаты по authorId
			const groupedResults = new Map<number, SaleSummary[]>();
			summary.forEach(item => {
				if (item.authorId) {
					if (!groupedResults.has(item.authorId)) {
						groupedResults.set(item.authorId, []);
					}
					const userResults = groupedResults.get(item.authorId);
					if (userResults) {
						userResults.push(item);
					}
				}
			});

			// Возвращаем результаты в том же порядке, что и cacheKeys
			return cacheKeys.map(key => {
				const { authorId } = JSON.parse(key);
				return groupedResults.get(authorId) || [];
			});
		});
	}

	load(authorId: number, filters: RealizationSummaryFilterDto): Promise<SaleSummary[]> {
		const cacheKey = JSON.stringify({ authorId, filters });
		return this.authorSummaryLoader.load(cacheKey);
	}
}
