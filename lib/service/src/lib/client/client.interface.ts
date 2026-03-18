import { RealizationFilterType } from '../realization/realization-filter.type';
import { IDNumber } from '../base-types';

export type ClientID = IDNumber;

export interface ClientWithSaleFilterInterface {
	withSale?: RealizationFilterType;
	withoutSale?: RealizationFilterType;
}

/**
 * Client Filter With Sale Interface - Интерфейс фильтра с учетом продаж
 *
 * @description Используется в ClientService.filter() для сложных фильтров с продажами.
 * Расширяет ClientWithSaleFilterInterface и добавляет id для точечного поиска.
 */
export interface ClientFilterWithSaleInterface extends ClientWithSaleFilterInterface {
	id?: number;
}

/**
 * Client Filter Interface - Интерфейс фильтра для ClientRepository
 *
 * @description Используется в ClientRepository.filter() для построения where условий.
 * Все поля опциональны и могут комбинироваться.
 */
/** Фильтр по лояльности компании (LoyaltyEntity) */
export interface ClientLoyaltyFilterInterface {
	enabled?: boolean;
}

/** Фильтр по Ozon: только клиенты, у которых есть контакт с BonusPerson */
export interface ClientOzonFilterInterface {
	enabled?: boolean;
}

export interface ClientFilterInterface {
	ids?: ClientID[];
	companyIds?: number[];
	/** Поиск по названию компании (ILIKE %companyName%) */
	companyName?: string;
	departmentIds?: number[];
	responsibleIds?: number[];
	accountIds?: number[];
	createdAt?: [Date, Date];
	infoFillPercent?: [number, number];
	/** Только клиенты, у чьей компании лояльность включена (company.loyalty.enabled) */
	loyalty?: ClientLoyaltyFilterInterface;
	/** Только клиенты с контактом-участником Ozon (Contact -> BonusPerson) */
	ozon?: ClientOzonFilterInterface;
}

/**
 * Client Filter Type - Тип для GraphQL Input
 *
 * @description Используется в ClientFilterInput (apps/back).
 * Совпадает с ClientFilterInterface для обеспечения типобезопасности.
 */
export type ClientFilterType = ClientFilterInterface;

export type ClientCreateType = {
	companyId: number;
	departmentId: number;
	responsibleId: number;
	potential?: number | null;
};

export type ClientUpdateType = Partial<ClientCreateType> & { id: ClientID };

export type ClientPatchType = {
	id: ClientID;
	companyId?: number;
	departmentId?: number;
	responsibleId?: number;
	potential?: number | null;
	info?: unknown;
	typeServiceIds?: number[];
	statusId?: number | null;
	statusBrakComment?: string | null;
	completless?: boolean | null;
	description?: string | null;
};

export interface UpdateClientResponsibleInterface {
	clientsNowPlan?: number | null;
	clientsNewPlan?: number | null;
	clientsFDMPlan?: number | null;
	clientsNewWithPotentialPlan?: number | null;
	meetingsPlan?: number | null;
	callsClientsNewPlan?: number | null;
	callsClientsFDMPlan?: number | null;
	realizationClientsNewPlan?: number | null;
	realizationClientsNewSumPlan?: number | null;
	potentialPositivePlan?: number | null;
	potentialNegativePlan?: number | null;
	potentialFDMPlan?: number | null;
	potentialNowPlan?: number | null;
	potentialDiffPlan?: number | null;
	clientsNowUnfilledPlan?: number | null;
	potentialFillPlan?: number | null;
	marginPlan?: number | null;
}

// Re-export the response interface
export * from './client-responsible-report.interface';
