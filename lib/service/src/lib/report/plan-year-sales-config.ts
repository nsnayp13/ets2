/**
 * Годовые планы продаж (компания и дивизионы по id секции менеджера).
 * Используются {@link PlanReportService} и отчётом KPI New (`managerKpiNewTeamReport`).
 */

/**
 * СТМ WIRKSAM в `prdt.brand` (совпадает с SQL `brand_id = 344903`).
 * Единый источник для lib; на бекенде реэкспорт как `WIRKSAM_BRAND_ID` в `manager-report.constants.ts`.
 */
export const PLAN_REPORT_WIRKSAM_BRAND_ID = 344903;

/**
 * Доля плана СТМ от общего плана продаж (как месячный Wirksam в снимке менеджера).
 * Синхронизировать с `docs/sales-plan-indicators-tz.md`, п. 4.
 */
export const PLAN_REPORT_STM_SALES_PLAN_SHARE = 0.3;

export const PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT = 3_800_000_000;

/** Годовой план продаж ТМ (Wirksam) от утверждённого общего годового плана. */
export function planReportWirksamYearlyPlanFromGeneral(generalYearlyPlan: number): number {
	return generalYearlyPlan * PLAN_REPORT_STM_SALES_PLAN_SHARE;
}

export type PlanReportSectionYearlyRow = {
	title: string;
	ids: readonly number[];
	plan: number;
};

/** Строки как в legacy `planYearDepartmentReport` — один план на группу id секций. */
export const PLAN_REPORT_SECTION_YEARLY_ROWS: readonly PlanReportSectionYearlyRow[] = [
	{ title: 'Дивизион 1', ids: [16], plan: 710_000_000 },
	{ title: 'Дивизион 2', ids: [17], plan: 705_000_000 },
	{ title: 'Екатеринбург + Челябинск', ids: [25, 6], plan: 338_000_000 },
	{ title: 'Санкт-Петербург', ids: [13], plan: 280_000_000 },
	{ title: 'Ростов-на-Дону', ids: [12], plan: 253_000_000 },
	{ title: 'Краснодар', ids: [9], plan: 170_000_000 },
	{ title: 'Красноярск', ids: [14], plan: 760_000_000 },
	{ title: 'Хабаровск', ids: [8], plan: 222_000_000 },
	{ title: 'Новосибирск + Новокузнецк', ids: [7, 22], plan: 362_000_000 },
] as const;

export function planReportFindSectionYearlyRow(
	sectionId: number,
): PlanReportSectionYearlyRow | undefined {
	return PLAN_REPORT_SECTION_YEARLY_ROWS.find(r => r.ids.includes(sectionId));
}

/** Id авторов реализаций в дивизионе по строке плана (все пользователи с `section.id` из группы). */
export function planReportAuthorIdsForSectionFromUsers(
	users: Array<{ id: number; section: { id: number } | null | undefined }>,
	sectionId: number,
): number[] {
	const row = planReportFindSectionYearlyRow(sectionId);
	if (row == null) {
		return [];
	}
	return users
		.filter(u => u.section != null && row.ids.includes(u.section.id))
		.map(u => u.id);
}
