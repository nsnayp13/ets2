/**
 * Client History Filter Interface - Интерфейс фильтра для ClientHistoryRepository
 *
 * @description Используется в ClientHistoryRepository.filter() для построения where условий.
 * Все поля опциональны и могут комбинироваться.
 */
export interface ClientHistoryFilterInterface {
	ids?: number[];
	clientIds?: number[];
	userIds?: number[];
	responsibleIds?: number[];
	dateCreateFrom?: Date;
	dateCreateTo?: Date;
	comment?: string;
}
