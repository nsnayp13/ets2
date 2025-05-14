import { UserService } from '../user/user.service';
import { Injectable } from '@nestjs/common';
import { RealizationService } from '../realization/realization.service';
import { GroupBy } from '../realization/realization-filter.output';

@Injectable()
export class PlanReportService {
	constructor(
		private userService: UserService,
		private realService: RealizationService,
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
	): {
		currentDayOfYear: number;
		daysInYear: number;
		percentCompleted: number;
		forecastCompletion: number;
		forecastPercent: number;
	} {
		const today = new Date();
		const currentDayOfYear = this.getDayOfYear(today);

		// Проверяем, високосный ли год
		const isLeapYear =
			(today.getFullYear() % 4 === 0 && today.getFullYear() % 100 !== 0) ||
			today.getFullYear() % 400 === 0;
		const daysInYear = isLeapYear ? 366 : 365;

		// Процент выполнения плана на сегодня
		const percentCompleted = Math.round((sum / plan) * 100);

		// Прогноз выполнения плана до конца года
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

	async planYearCompanyReport() {
		const salesByDepartment = await this.realService.summary({
			period: [new Date('2025-01-01'), new Date()],
		});
		const companySum = salesByDepartment[0].sum;
		const companyPlan = 3855300000;
		return { ...this.calculatePlanProgress(companySum, companyPlan), ...{ sum: companySum } };
	}

	async planYearDepartmentReport() {
		let items: any[] = [
			{
				title: 'Дивизион 1',
				ids: [16],
				plan: 713000000,
			},
			{
				title: 'Дивизион 2',
				ids: [17],
				plan: 770000000,
			},
			{
				title: 'Екатеринбург + Челябинск',
				ids: [25, 6],
				plan: 343000000,
			},
			{
				title: 'Санкт-Петербург',
				ids: [13],
				plan: 298300000,
			},
			{
				title: 'Ростов-на-Дону',
				ids: [12],
				plan: 260000000,
			},
			{
				title: 'Краснодар',
				ids: [9],
				plan: 168000000,
			},
			{
				title: 'Красноярск',
				ids: [14],
				plan: 764000000,
			},
			{
				title: 'Хабаровск',
				ids: [8],
				plan: 189000000,
			},
			{
				title: 'Новосибирск + Новокузнецк',
				ids: [7, 22],
				plan: 350000000,
			},
		];

		const users = await this.userService.getRepo().findAll({ populate: ['department'] });
		const salesByAuthor = await this.realService.summary({
			period: [new Date('2025-01-01'), new Date()],
			groupBy: [GroupBy.AUTHOR],
		});

		items = items
			.map(i => {
				// const departments = this.common
				// 	.getDepartmentList()
				// 	.filter(d => i.ids.includes(d.id));
				const departmentUsers = users.filter(
					u => u.department && i.ids.includes(u.department.id),
				);

				const sum = salesByAuthor
					.filter(s => departmentUsers.map(u => u.id).includes(s.authorId))
					.reduce((acc, item) => acc + +item.sum, 0);

				//i.departments = departments;

				i.sum = sum;

				return { ...i, ...this.calculatePlanProgress(sum, i.plan) };
			})
			.sort((a, b) => (a.percentCompleted > b.percentCompleted ? -1 : 1));

		return items;

		// this.companySales = this.calculatePlanProgress(companySum, companyPlan);
		// console.log(this.items, this.companySales);
	}
}
