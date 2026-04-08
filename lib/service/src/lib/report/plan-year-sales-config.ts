/**
 * Годовые планы продаж (компания и дивизионы по id секции менеджера).
 * Используются {@link PlanReportService} и отчётом KPI New (`managerKpiNewTeamReport`).
 */
export const PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT = 3_800_000_000;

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
