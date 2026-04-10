import { Injectable } from '@nestjs/common';
import { RealizationService } from '../realization/realization.service';
import { GroupBy } from '@ets/types/ts';
import { UserRepository } from '../user/user.repository';
import {
	PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT,
	PLAN_REPORT_SECTION_YEARLY_ROWS,
	PLAN_REPORT_WIRKSAM_BRAND_ID,
	planReportAuthorIdsForSectionFromUsers,
	planReportFindSectionYearlyRow,
	planReportWirksamYearlyPlanFromGeneral,
	type PlanReportSectionYearlyRow,
} from './plan-year-sales-config';

@Injectable()
export class PlanReportService {
	constructor(
		private realService: RealizationService,
		private userRepo: UserRepository,
	) {}

	private getDayOfYear(date: Date): number {
		const start = new Date(date.getFullYear(), 0, 0);
		const diff = date.getTime() - start.getTime();
		const oneDay = 1000 * 60 * 60 * 24;
		return Math.floor(diff / oneDay);
	}

	private calculatePlanProgress(
		sum: number,
		plan: number,
		referenceDate: Date,
	): {
		currentDayOfYear: number;
		daysInYear: number;
		percentCompleted: number;
		forecastCompletion: number;
		forecastPercent: number;
	} {
		const currentDayOfYear = this.getDayOfYear(referenceDate);

		const isLeapYear =
			(referenceDate.getFullYear() % 4 === 0 && referenceDate.getFullYear() % 100 !== 0) ||
			referenceDate.getFullYear() % 400 === 0;
		const daysInYear = isLeapYear ? 366 : 365;

		const percentCompleted = Math.round((sum / plan) * 100);

		const dailyAverage = Math.round(sum / currentDayOfYear);
		const forecastCompletion = dailyAverage * daysInYear;
		const forecastPercent = Math.round((forecastCompletion / plan) * 100);

		return {
			currentDayOfYear,
			daysInYear,
			percentCompleted,
			forecastCompletion,
			forecastPercent,
		};
	}

	yearToDatePeriod(endDate: Date): [Date, Date] {
		const y = endDate.getFullYear();
		return [new Date(y, 0, 1, 0, 0, 0, 0), endDate];
	}

	/** Утверждённый годовой план продаж по компании (см. `PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT`). */
	getCompanyYearlySalesPlanAmount(): number {
		return PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT;
	}

	/**
	 * Годовой план продаж ТМ (Wirksam) по компании: общий годовой план × `PLAN_REPORT_STM_SALES_PLAN_SHARE`
	 * (как `wirksamSalesPlanAmount` в месячном снимке).
	 */
	getCompanyYearlyWirksamSalesPlanAmount(): number {
		return planReportWirksamYearlyPlanFromGeneral(PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT);
	}

	/**
	 * Годовой план ТМ по дивизиону: план строки `PLAN_REPORT_SECTION_YEARLY_ROWS` × доля СТМ.
	 * При отсутствии строки для `sectionId` — 0 (как `sectionPlanRow?.plan ?? 0` для общего года).
	 */
	getSectionYearlyWirksamSalesPlanAmount(sectionId: number): number {
		const row = planReportFindSectionYearlyRow(sectionId);
		return planReportWirksamYearlyPlanFromGeneral(row?.plan ?? 0);
	}

	/** Строка годового плана по id секции пользователя (как в `planYearDepartmentReport`). */
	findSectionYearlySalesPlanRow(sectionId: number): PlanReportSectionYearlyRow | undefined {
		return planReportFindSectionYearlyRow(sectionId);
	}

	/** Факт продаж YTD по компании (как `planYearCompanyReport`, без фильтра клиентов). */
	async getCompanyYearlySalesFactToDate(endDate: Date): Promise<number> {
		const rows = await this.realService.summary({ period: this.yearToDatePeriod(endDate) });
		return Number(rows[0]?.sum ?? 0);
	}

	/**
	 * Факт продаж YTD по компании только по бренду Wirksam (`PLAN_REPORT_WIRKSAM_BRAND_ID`),
	 * тот же `yearToDatePeriod(endDate)`, что {@link getCompanyYearlySalesFactToDate}.
	 */
	async getCompanyYearlyWirksamSalesFactToDate(endDate: Date): Promise<number> {
		const rows = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			brandIds: [PLAN_REPORT_WIRKSAM_BRAND_ID],
		});
		return Number(rows[0]?.sum ?? 0);
	}

	/** Все пользователи с связью `section` (для батча дивизионов KPI / план отчёта). */
	findAllUsersWithSectionForPlanReport(): Promise<
		Array<{ id: number; section: { id: number } | null | undefined }>
	> {
		return this.userRepo.findAll({ populate: ['section'] });
	}

	/** Сумма продаж YTD по списку авторов (реализации). */
	async sumSalesByAuthorsYearToDate(authorIds: number[], endDate: Date): Promise<number> {
		if (authorIds.length === 0) {
			return 0;
		}
		const salesByAuthor = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			groupBy: [GroupBy.AUTHOR],
		});
		return salesByAuthor
			.filter(s => s.authorId != null && authorIds.includes(s.authorId))
			.reduce((acc, item) => acc + Number(item.sum ?? 0), 0);
	}

	/**
	 * Сумма продаж YTD Wirksam по тем же `authorIds`, период как у {@link sumSalesByAuthorsYearToDate}
	 * (`brandIds: [PLAN_REPORT_WIRKSAM_BRAND_ID]`).
	 */
	async sumWirksamSalesByAuthorsYearToDate(authorIds: number[], endDate: Date): Promise<number> {
		if (authorIds.length === 0) {
			return 0;
		}
		const salesByAuthor = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			groupBy: [GroupBy.AUTHOR],
			authorIds,
			brandIds: [PLAN_REPORT_WIRKSAM_BRAND_ID],
		});
		return salesByAuthor.reduce((acc, item) => acc + Number(item.sum ?? 0), 0);
	}

	/**
	 * Факт YTD по дивизиону: авторы — пользователи, у которых `section.id` входит в ту же группу,
	 * что и переданный `sectionId` (как в `planYearDepartmentReport`).
	 */
	async getSectionYearlySalesFactToDate(
		sectionId: number,
		endDate: Date,
		preloadedUsers?: Array<{ id: number; section: { id: number } | null | undefined }>,
	): Promise<number> {
		const users =
			preloadedUsers ?? (await this.findAllUsersWithSectionForPlanReport());
		const authorIds = planReportAuthorIdsForSectionFromUsers(users, sectionId);
		return this.sumSalesByAuthorsYearToDate(authorIds, endDate);
	}

	/**
	 * Факт YTD Wirksam по дивизиону: те же `authorIds`, что {@link getSectionYearlySalesFactToDate}
	 * (`planReportAuthorIdsForSectionFromUsers`), плюс фильтр бренда Wirksam.
	 */
	async getSectionYearlyWirksamSalesFactToDate(
		sectionId: number,
		endDate: Date,
		preloadedUsers?: Array<{ id: number; section: { id: number } | null | undefined }>,
	): Promise<number> {
		const users =
			preloadedUsers ?? (await this.findAllUsersWithSectionForPlanReport());
		const authorIds = planReportAuthorIdsForSectionFromUsers(users, sectionId);
		return this.sumWirksamSalesByAuthorsYearToDate(authorIds, endDate);
	}

	/** Помесячный ряд продаж YTD без фильтра авторов (вся компания). */
	async getCompanyMonthlySalesSeries(
		endDate: Date,
	): Promise<Array<{ month: string; sum: number }>> {
		const rows = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			groupBy: [GroupBy.MONTH],
		});
		return PlanReportService.normalizeMonthSeriesRows(rows);
	}

	/** Помесячный ряд продаж YTD по авторам (дивизион / отчёт). */
	async getMonthlySalesSeriesForAuthorIds(
		authorIds: number[],
		endDate: Date,
	): Promise<Array<{ month: string; sum: number }>> {
		if (authorIds.length === 0) {
			return [];
		}
		const rows = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			groupBy: [GroupBy.MONTH],
			authorIds,
		});
		return PlanReportService.normalizeMonthSeriesRows(rows);
	}

	/**
	 * Помесячные суммы продаж по каждому автору за полный календарный год (12 значений, индекс 0 = январь).
	 * Один запрос к сводке: `MONTH` + `AUTHOR`.
	 */
	async getMonthlySalesByAuthorForCalendarYear(
		authorIds: number[],
		year: number,
	): Promise<Map<number, number[]>> {
		const empty = (): number[] => Array.from({ length: 12 }, () => 0);
		if (authorIds.length === 0) {
			return new Map();
		}
		const period: [Date, Date] = [
			new Date(year, 0, 1, 0, 0, 0, 0),
			new Date(year, 11, 31, 23, 59, 59, 999),
		];
		const rows = await this.realService.summary({
			period,
			groupBy: [GroupBy.MONTH, GroupBy.AUTHOR],
			authorIds,
		});
		const out = new Map<number, number[]>();
		for (const id of authorIds) {
			out.set(id, empty());
		}
		for (const row of rows as Array<{ month?: unknown; authorId?: number; sum?: unknown }>) {
			const aid = row.authorId;
			if (aid == null || !authorIds.includes(aid)) {
				continue;
			}
			const m = row.month;
			let monthStr = '';
			if (m instanceof Date) {
				monthStr = m.toISOString().slice(0, 10);
			} else if (typeof m === 'string') {
				monthStr = m.length >= 10 ? m.slice(0, 10) : m;
			}
			if (monthStr.length < 10) {
				continue;
			}
			const y = Number(monthStr.slice(0, 4));
			const mo = Number(monthStr.slice(5, 7)) - 1;
			if (y !== year || mo < 0 || mo >= 12) {
				continue;
			}
			const arr = out.get(aid);
			if (arr != null) {
				arr[mo] += Number(row.sum ?? 0);
			}
		}
		return out;
	}

	private static normalizeMonthSeriesRows(
		rows: Array<{ month?: unknown; sum?: unknown }>,
	): Array<{ month: string; sum: number }> {
		const out = rows
			.map(r => {
				const m = r.month;
				let monthStr = '';
				if (m instanceof Date) {
					monthStr = m.toISOString().slice(0, 10);
				} else if (typeof m === 'string') {
					monthStr = m.length >= 10 ? m.slice(0, 10) : m;
				}
				return { month: monthStr, sum: Number(r.sum ?? 0) };
			})
			.filter(r => r.month.length > 0);
		out.sort((a, b) => a.month.localeCompare(b.month));
		return out;
	}

	async planYearCompanyReport(endDate: Date = new Date()) {
		const companySum = await this.getCompanyYearlySalesFactToDate(endDate);
		const companyPlan = PLAN_REPORT_COMPANY_YEARLY_SALES_PLAN_AMOUNT;
		return {
			...this.calculatePlanProgress(companySum, companyPlan, endDate),
			sum: companySum,
		};
	}

	async planYearDepartmentReport(endDate: Date = new Date()) {
		let items: Array<PlanReportSectionYearlyRow & Record<string, unknown>> = [
			...PLAN_REPORT_SECTION_YEARLY_ROWS,
		];

		const users = await this.userRepo.findAll({ populate: ['section'] });
		const salesByAuthor = await this.realService.summary({
			period: this.yearToDatePeriod(endDate),
			groupBy: [GroupBy.AUTHOR],
		});

		items = items
			.map(i => {
				const departmentUsers = users.filter(
					u => u.section != null && i.ids.includes(u.section.id),
				);

				const sum = salesByAuthor
					.filter(s => departmentUsers.map(u => u.id).includes(s.authorId))
					.reduce((acc, item) => acc + +item.sum, 0);

				return { ...i, sum, ...this.calculatePlanProgress(sum, i.plan, endDate) };
			})
			.sort((a, b) => (a.percentCompleted > b.percentCompleted ? -1 : 1));

		return items;
	}
}
