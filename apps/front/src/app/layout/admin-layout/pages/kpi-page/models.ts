/**
 * Типы для изолированного компонента StatMonitor (KPI), перенесённые из etsgroup9.
 * Сущности GraphQL снимка менеджера — из `yarn generate:back-gql` → `@common/back-gql/graphql`.
 */
import {
	ManagerKpiBaseOutput,
	ManagerKpiCardStripOutput,
	ManagerKpiMetricValuesOutput,
	ManagerKpiMetricsOutput,
	ManagerSalesPlanSnapshotOutput,
} from '../../../../../../../common/back-gql/graphql';

/** Согласованы с `ManagerKpiMetricValuesOutput` и остальными `*Output` в back.gql. */
export type ManagerKpiMetricValuesGql = ManagerKpiMetricValuesOutput;
export type ManagerKpiBaseGql = ManagerKpiBaseOutput;
export type ManagerKpiMetricsGql = ManagerKpiMetricsOutput;
export type ManagerKpiCardStripGql = ManagerKpiCardStripOutput;
export type ManagerSalesPlanSnapshotGql = ManagerSalesPlanSnapshotOutput;

export interface IManager {
	isSaleDepartment: boolean;
	id: number;
	partner: number;
	cid: number | null;
	email: string;
	icq: string;
	lastName: string;
	name: string;
	phone: string;
	position: string;
	secondName: string;
	skype: string;
	visible_in_contacts: boolean;
	departmentId?: number;
	fullName?: string;
	active?: boolean;
	customerId?: number;
	departments?: number[];
	divisions?: number[];
	shortName?: string;
	roles?: unknown[];
	userDepartmentId?: number;
	userSectionId?: number;
	/** Из GraphQL: photoFile.filepath — путь к фото пользователя */
	photoFile?: { filepath?: string | null } | null;
}

export interface UserRaw {
	userId: number;
	potential: number;
	plan: number;
	fact: number;
	factToday: number;
	clientsWithPotential: number;
	clientsWithPlan: number;
	clientsWithOrder: number;
	pdzStart: number;
	pdzNow: number;
	percent: number;
	invoice_received: number;
	invoice_received_false: number;
}

/**
 * Поля верхней KPI-полосы, выведенные из `ManagerSalesPlanSnapshotOutput` для сравнения со stat-monitor/all.
 */
export interface SnapshotKpiCardView {
	readonly clientsWithPotential: number;
	readonly clientsWithPlan: number;
	readonly clientsWithOrder: number;
	readonly potential: number;
	readonly plan: number;
	readonly fact: number;
	readonly forecast: number;
	readonly planDonePercent: number;
	readonly pdzPercent: number;
	readonly pdzNow: number;
	readonly percents: [number, number, number];
	readonly percDeg: number;
	/** Доля наценки к объёму продаж, % (как legacy `percent` из sale_sum − cost). */
	readonly marginToSalesPercent: number;
}

export interface UserDataStatMonitor extends UserRaw {
	forecast: number;
	planDay: number;
	planTodayDonePercent: number;
	planDonePercent: number;
	manager: IManager;
	pdzPercent: number;
	percents: number[];
	percDeg: number;
	/** Старый отчёт (HTTP) — больше не заполняется на KPI. */
	reportResponsible?: ReportResponsible;
	/** План/факт и портфель с бэка Nest (`managerSalesPlanSnapshots`). */
	salesPlanSnapshot?: ManagerSalesPlanSnapshotGql | null;
}

export interface ReportResponsible {
	userId?: number;
	callsOff?: number;
	fillsOff?: number;
	sellsOff?: number;
	clientsNewPlan?: number;
	clientsNew?: number;
	clientsNewOff?: number;
	callsClientsFDMPlan?: number;
	callsClientsFDM?: number;
	callsClientsFDMOff?: number;
	meetingsPlan?: number;
	meetings?: number;
	meetingsOff?: number;
	potentialPositivePlan?: number;
	potentialPositive?: number;
	potentialPositiveOff?: number;
	potentialNegativePlan?: number;
	potentialNegative?: number;
	potentialNegativeOff?: number;
	potentialFillPlan?: number;
	potentialFill?: number;
	potentialFillOff?: number;
	clientsNowUnfilledPlan?: number;
	clientsNowUnfilled?: number;
	clientsNowUnfilledOff?: number;
	realizationClientsNewPlan?: number;
	realizationClientsNew?: number;
	realizationClientsNewOff?: number;
	realizationClientsNewSumPlan?: number;
	realizationClientsNewSum?: number;
	realizationClientsNewSumOff?: number;
	marginPlan?: number;
	margin?: number;
	marginOff?: number;
}

export interface SiteApiResponse<T> {
	response: {
		data?: T;
		error: boolean;
		errorDescription?: string;
	};
}
