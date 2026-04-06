import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { catchError, map } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { KPI_STAT_MONITOR_USER_FILTER } from '../constants';
import { AuthStore } from '../../../../stores/auth.store';
import { IManager, ManagerSalesPlanSnapshotGql, UserDataStatMonitor } from '../models';
import { MANAGER_SALES_PLAN_SNAPSHOTS } from '../manager-sales-plan-snapshots.query';
import { StatMonitorUserComponent } from '../stat-monitor-user/stat-monitor-user.component';

import { GET_USERS } from '../../../../../shared/graphql/users/users.query';
import {
	mapSectionToStatMonitor,
	mapUserToManager,
	type StatMonitorSection,
	type UserForStatMonitor,
} from './stat-monitor.mappers';
import { GET_SECTIONS_QUERY, type SectionForStatMonitor } from '../sections.query';

function snapshotHasSalesPlan(s: ManagerSalesPlanSnapshotGql): boolean {
	const plan = s?.kpiBase?.salesMonthlyPlanAmount;
	return plan != null && Number(plan) > 0;
}

const workDays: Record<string, string> = {
	'2022': '11111111100000110000011000001100000110000011000001100100110000001110001100000110000011000001100000110000011000001100000111100011110001100000110000011000001100000111000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100001110000011000001100000110000011000001100000110000011000001',
	'2023': '11111111000001100000110000011000001100000110000011000101100000110010011000001100000110000011000001100000110000011000001110000110100011000001100000110000011000001110000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001110000110000011000001100000110000011000001100000110000011',
	'2024': '111111110000110000011000001100000110000011000001100001110000011000011100000110000011000001100000110000011000001100000110010011000101100000110000011000001100000110010011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000111000011000001100000110000011000001100000110000011000001100',
	'2025': '11111111001100000110000011000001100000110000011000001110000110000011100001100000110000011000001100000110000011000001100010110000111000001100000110000011000001100010110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001101000110000011000001100000110000011000001100000110000011000',
	// Временно как 2025; заменить на данные с isdayoff.ru для 2026
	'2026': '11111111111000001100000110000011000001100000110000011100001100000111000011000001100000110000011000001100000110000011000011100000111000011000001100000110000011000011100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011000001100000110000011001001100000110000011000001100000110000011000001100000110001',
};

const months = [
	'Январь',
	'Февраль',
	'Март',
	'Апрель',
	'Май',
	'Июнь',
	'Июль',
	'Август',
	'Сентябрь',
	'Октябрь',
	'Ноябрь',
	'Декабрь',
];

@Component({
	selector: 'ets-stat-monitor',
	standalone: true,
	imports: [CommonModule, StatMonitorUserComponent],
	templateUrl: './stat-monitor.component.html',
	styleUrl: './stat-monitor.component.css',
})
export class StatMonitorComponent implements OnInit {
	managers: IManager[] = [];
	me: IManager | null = null;
	calculatedData: UserDataStatMonitor[] = [];
	data: UserDataStatMonitor[] = [];
	selectedSection: number | null = null;
	userSections: StatMonitorSection[] = [];
	filteredSections: StatMonitorSection[] | null = null;
	treeSections: StatMonitorSection[] = [];
	workDaysYear = workDays[new Date().getFullYear().toString()] ?? '';
	monthName = months[new Date().getMonth()];
	date = new Date();
	workDays: {
		w1: unknown[];
		w2: unknown[];
		workDays: number;
		restWorkDays: number;
	} = { w1: [], w2: [], workDays: 0, restWorkDays: 0 };
	userVisibles: Record<string, boolean> = {};
	/** @deprecated Временно отключено: allowed-sections. Вернуть при ограничении доступа по секциям. */
	allowedSectionIds: number[] = [];
	/** Снимок плана/факта по userId из GraphQL `managerSalesPlanSnapshots`. */
	private snapshotsByUserId = new Map<number, ManagerSalesPlanSnapshotGql>();
	private readonly authStore = inject(AuthStore);
	private readonly apollo = inject(Apollo);

	getNumberDayInYear(date: Date): number {
		const start = new Date(date.getFullYear(), 0, 0);
		const diff = date.getTime() - start.getTime();
		const oneDay = 1000 * 60 * 60 * 24;
		return Math.floor(diff / oneDay);
	}

	getWorkDaysMonth(_month: number): void {
		const nowDayNumber = this.getNumberDayInYear(new Date());
		const lastDayMonthNumber = this.getNumberDayInYear(
			new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0),
		);
		const firstDayMonthNumber = this.getNumberDayInYear(
			new Date(new Date().getFullYear(), new Date().getMonth(), 1),
		);
		const days = this.workDaysYear.split('');
		const daysAllMonth = [...days].splice(
			firstDayMonthNumber - 1,
			lastDayMonthNumber - firstDayMonthNumber + 1,
		);
		const daysBeforeToday = [...days].splice(
			firstDayMonthNumber - 1,
			nowDayNumber - firstDayMonthNumber + 1,
		);
		this.workDays = {
			w1: daysAllMonth.filter(i => i === '0'),
			w2: daysBeforeToday.filter(i => i === '0'),
			workDays: daysAllMonth.filter(i => i === '0').length,
			restWorkDays:
				daysAllMonth.filter(i => i === '0').length -
				daysBeforeToday.filter(i => i === '0').length,
		};
	}

	findChildSections(id: number): StatMonitorSection[] {
		let found = this.userSections.filter(i => i.parentId === id) || [];
		found.forEach(i => {
			found = found.concat(this.findChildSections(i.id));
		});
		return found;
	}

	filterSection(id: number): StatMonitorSection[] | null {
		if (id) {
			const root = this.userSections.find(i => i.id === id);
			if (!root) return null;
			let sections = [root];
			sections = sections.concat(this.findChildSections(id));
			return sections;
		}
		return null;
	}

	filterUsers(data: UserDataStatMonitor[]): void {
		let next = data;
		if (this.filteredSections?.length) {
			const sections = this.filteredSections;
			next = data.filter(item => sections.some(s => s.id === item.manager?.userSectionId));
		}
		this.data = [...next].sort((a, b) => (a.planDonePercent > b.planDonePercent ? -1 : 1));
	}

	selectSection(e: Event): void {
		const target = e.target as HTMLSelectElement;
		const value = target.value;
		this.selectedSection = value === '' ? null : +value;
		this.filteredSections =
			this.selectedSection !== null ? this.filterSection(this.selectedSection) : null;
		this.filterUsers(this.calculatedData);
	}

	ngOnInit(): void {
		this.getWorkDaysMonth(3);

		// Ограничение по allowed-sections временно отключено — показываем всех менеджеров из GetUsers (роли 34/35, active).
		// const profileId = this.authStore.profile()?.userId ?? 0;
		// this.http.get<number[]>(`${KPI_API_BASE}/allowed-sections/${profileId}`).subscribe({ ... });

		this.loadSectionsAndUsers();

		setInterval(() => this.getData(), 10 * 60 * 1000);
	}

	/** Секции (фильтр в UI) + менеджеры GetUsers + снимки managerSalesPlanSnapshots. */
	private loadSectionsAndUsers(): void {
		const sections$ = this.apollo
			.query<{ sections: SectionForStatMonitor[] }>({
				query: GET_SECTIONS_QUERY,
			})
			.pipe(map(res => (res.data?.sections ?? []).map(mapSectionToStatMonitor)));

		const users$ = this.apollo
			.query<{ users: UserForStatMonitor[] }>({
				query: GET_USERS,
				variables: {
					filter: {
						roleIds: [...KPI_STAT_MONITOR_USER_FILTER.roleIds],
						active: KPI_STAT_MONITOR_USER_FILTER.active,
					},
				},
			})
			.pipe(map(res => (res.data?.users ?? []).map(mapUserToManager)));

		forkJoin({ sections: sections$, users: users$ }).subscribe({
			next: ({ sections, users }) => {
				this.userSections = sections;
				this.selectedSection = null;
				this.filteredSections = null;
				this.managers = users;
				const profileId = this.authStore.profile()?.userId ?? null;
				if (users.length && profileId != null) {
					this.me = users.find(m => m.id === profileId) ?? users[0];
				} else if (users.length) {
					this.me = users[0];
				}
				this.treeSections = sections;
				this.getData();
			},
			error: () => {
				this.treeSections = [];
				this.managers = [];
				this.data = [];
			},
		});
	}

	/**
	 * Строки KPI только из GetUsers + managerSalesPlanSnapshots (без stat-monitor/all).
	 */
	private rebuildDataFromSnapshots(snapshots: ManagerSalesPlanSnapshotGql[]): void {
		this.snapshotsByUserId = new Map(snapshots.map(s => [s.userId, s]));
		if (!this.me && this.managers.length) {
			this.me = this.managers[0];
		}

		const rows: UserDataStatMonitor[] = this.managers
			.filter(m => this.snapshotsByUserId.has(m.id))
			.map(manager => {
				const s = this.snapshotsByUserId.get(manager.id) ?? null;
				const planNum =
					s?.kpiBase?.salesMonthlyPlanAmount != null
						? Number(s.kpiBase.salesMonthlyPlanAmount)
						: 0;
				const fact = s?.kpiBase?.salesMonthlyFactAmount ?? 0;
				const planDonePercent =
					Number.isFinite(planNum) && planNum > 0 && fact > 0
						? Math.round((fact / planNum) * 100)
						: 0;
				let percDeg = Math.round((180 * planDonePercent) / 100);
				if (percDeg < 0) {
					percDeg = 0;
				}
				if (percDeg > 180) {
					percDeg = 180;
				}

				return {
					userId: manager.id,
					potential: 0,
					plan: 0,
					fact: 0,
					factToday: 0,
					clientsWithPotential: 0,
					clientsWithPlan: 0,
					clientsWithOrder: 0,
					pdzStart: 0,
					pdzNow: 0,
					percent: 0,
					invoice_received: 0,
					invoice_received_false: 0,
					forecast: 0,
					planDay: 0,
					planTodayDonePercent: 0,
					planDonePercent,
					pdzPercent: 50,
					manager,
					percents: [0, 100, 0],
					percDeg,
					salesPlanSnapshot: s,
				};
			});
		this.calculatedData = rows;
		this.filterUsers(rows);
	}

	onVisibleChange(event: { visible: boolean; userId: number }): void {
		this.userVisibles[event.userId.toString()] = event.visible;
	}

	getVisible(userId: number): boolean {
		return this.userVisibles[userId.toString()] ?? false;
	}

	getData(): void {
		const userIds = this.managers.map(m => m.id);
		if (userIds.length === 0) {
			this.snapshotsByUserId = new Map();
			this.rebuildDataFromSnapshots([]);
			return;
		}
		this.apollo
			.query<{ managerSalesPlanSnapshots: ManagerSalesPlanSnapshotGql[] }>({
				query: MANAGER_SALES_PLAN_SNAPSHOTS,
				variables: { filter: { userIds } },
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(r => (r.data?.managerSalesPlanSnapshots ?? []).filter(snapshotHasSalesPlan)),
				catchError(() => of([])),
			)
			.subscribe({
				next: snaps => this.rebuildDataFromSnapshots(snaps),
				error: () => this.rebuildDataFromSnapshots([]),
			});
	}
}
