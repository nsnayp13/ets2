/**
 * Типы для изолированного компонента StatMonitor (KPI), перенесённые из etsgroup9.
 */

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

export interface UserDataStatMonitor extends UserRaw {
	forecast: number;
	planDay: number;
	planTodayDonePercent: number;
	planDonePercent: number;
	manager: IManager;
	pdzPercent: number;
	percents: number[];
	percDeg: number;
	reportResponsible?: ReportResponsible;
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
