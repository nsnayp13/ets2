import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { map } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import { KPI_API_BASE, KPI_REPORT_RESPONSIBLE_URL } from '../constants';
import { AuthStore } from '../../../../stores/auth.store';
import {
	IManager,
	ReportResponsible,
	SiteApiResponse,
	UserDataStatMonitor,
	UserRaw,
} from '../models';
import { NumberFormatPipe } from '../number-format.pipe';
import { StatMonitorUserComponent } from '../stat-monitor-user/stat-monitor-user.component';

import { GET_USERS } from '../../../../../shared/graphql/users/users.query';
import {
	mapSectionToStatMonitor,
	mapUserToManager,
	type StatMonitorSection,
	type UserForStatMonitor,
} from './stat-monitor.mappers';
import { GET_SECTIONS_QUERY } from '../sections.query';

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
	imports: [CommonModule, StatMonitorUserComponent, NumberFormatPipe],
	templateUrl: './stat-monitor.component.html',
	styleUrl: './stat-monitor.component.css',
})
export class StatMonitorComponent implements OnInit {
	managers: IManager[] = [];
	me: IManager | null = null;
	rawData: UserRaw[] = [];
	calculatedData: UserDataStatMonitor[] = [];
	data: UserDataStatMonitor[] = [];
	selectedSection: number | null = null;
	userSections: StatMonitorSection[] = [];
	filteredSections: StatMonitorSection[] | null = null;
	treeSections: StatMonitorSection[] = [];
	workDaysYear = workDays[new Date().getFullYear().toString()] ?? '';
	monthName = months[new Date().getMonth()];
	reportResponsible: unknown[] | null = null;
	date = new Date();
	workDays: {
		w1: unknown[];
		w2: unknown[];
		workDays: number;
		restWorkDays: number;
	} = { w1: [], w2: [], workDays: 0, restWorkDays: 0 };
	userVisibles: Record<string, boolean> = {};
	/** ID секций, доступных пользователю (руководитель или user_access_division_site). */
	allowedSectionIds: number[] = [];
	private readonly baseUri = KPI_API_BASE;
	private readonly authStore = inject(AuthStore);
	private readonly http = inject(HttpClient);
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
		// Нет доступа ни к одной секции (Sections не вернули ничего) — не показываем ничего
		if (this.allowedSectionIds.length === 0) {
			this.data = [];
			return;
		}
		// Секция выбрана — только пользователи выбранной секции
		if (this.filteredSections?.length) {
			const sections = this.filteredSections;
			data = data.filter(item => sections.some(s => s.id === item.manager?.userSectionId));
		} else {
			// Секция не выбрана — только пользователи из доступных секций
			data = data.filter(item =>
				this.allowedSectionIds.includes(item.manager?.userSectionId ?? 0),
			);
		}
		// Сортировка по % выполнения плана по убыванию — как в etsgroup9
		this.data = [...data].sort((a, b) => (a.planDonePercent > b.planDonePercent ? -1 : 1));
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

		// Сначала всегда запрашиваем разрешённые секции (проверка доступа), затем всё остальное
		const profileId = this.authStore.profile()?.userId ?? 0;
		this.http.get<number[]>(`${this.baseUri}/allowed-sections/${profileId}`).subscribe({
			next: sectionIds => {
				this.allowedSectionIds = Array.isArray(sectionIds) ? sectionIds : [];
				this.loadSectionsAndUsers();
			},
			error: () => {
				this.allowedSectionIds = [];
				this.loadSectionsAndUsers();
			},
		});

		setInterval(() => this.getData(), 10 * 60 * 1000);
	}

	/** Загружает секции, пользователей и данные после получения allowedSectionIds. */
	private loadSectionsAndUsers(): void {
		const sections$ = this.apollo
			.query<{ sections: { id: number; title?: string | null }[] }>({
				query: GET_SECTIONS_QUERY,
			})
			.pipe(map(res => (res.data?.sections ?? []).map(mapSectionToStatMonitor)));

		const users$ = this.apollo
			.query<{ users: UserForStatMonitor[] }>({
				query: GET_USERS,
				variables: { filter: {} },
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
				this.treeSections =
					this.allowedSectionIds.length > 0
						? sections.filter(s => this.allowedSectionIds.includes(s.id))
						: [];
				// Нет доступа ни к одной секции — не запрашиваем данные, таблица пустая
				if (this.allowedSectionIds.length === 0) {
					this.rawData = [];
					this.data = [];
				} else {
					this.getData();
				}
			},
			error: () => {
				this.treeSections = [];
				this.rawData = [];
				this.data = [];
			},
		});
	}

	rebuildData(rawData: UserRaw[]): void {
		const workDaysCount = this.workDays.workDays || 1; // избегаем деления на 0
		const restWorkDays = this.workDays.restWorkDays;
		const managersMap = new Map<number, IManager>();
		this.managers.forEach(m => managersMap.set(m.id, m));
		rawData.forEach(item => {
			if (!managersMap.has(item.userId)) {
				managersMap.set(item.userId, {
					id: item.userId,
					partner: 0,
					cid: item.userId,
					isSaleDepartment: false,
					email: '',
					icq: '',
					lastName: '',
					name: '',
					phone: '',
					position: '',
					secondName: '',
					skype: '',
					visible_in_contacts: false,
					fullName: 'Менеджер ' + item.userId,
				});
			}
		});
		if (!this.me && this.managers.length) this.me = this.managers[0];

		const data: UserDataStatMonitor[] = rawData
			.map(item => {
				// planDay считаем на фронте (как в etsgroup9), с бэка не приходит
				const planDay =
					item.plan > 0 && workDaysCount > 0 ? Math.round(item.plan / workDaysCount) : 0;
				let pdzPercent = 50;
				if (item.pdzStart === 0) {
					pdzPercent = item.pdzNow === 0 ? 50 : 100;
				} else {
					pdzPercent = Math.round((item.pdzNow * 100) / (item.pdzStart * 2));
				}
				const planTodayDonePercent =
					item.factToday > 0 && planDay > 0
						? Math.round((item.factToday / planDay) * 100)
						: 0;
				const planDonePercent =
					item.fact > 0 && item.plan > 0 ? Math.round((item.fact / item.plan) * 100) : 0;
				const denom = workDaysCount - restWorkDays;
				const forecastT = denom > 0 ? (item.fact * workDaysCount) / denom : item.fact;
				const percent1 = (item.fact / forecastT) * 100;
				const percent3 = (forecastT / item.plan) * 100;
				let percDeg = Math.round((180 * planDonePercent) / 100);
				if (percDeg < 0) percDeg = 0;
				if (percDeg > 180) percDeg = 180;
				const manager = managersMap.get(item.userId);
				if (!manager) return null;
				const row: UserDataStatMonitor = {
					...item,
					pdzPercent,
					planDay,
					forecast: Math.round(forecastT),
					planTodayDonePercent,
					planDonePercent,
					manager,
					percents: [percent1, 100 - percent1, percent3],
					percDeg,
					reportResponsible: (this.reportResponsible as ReportResponsible[] | null)?.find(
						r => r.userId != null && +r.userId === +item.userId,
					),
				};
				return row;
			})
			.filter((row): row is UserDataStatMonitor => row != null);
		this.calculatedData = data;
		this.filterUsers(data);
	}

	onVisibleChange(event: { visible: boolean; userId: number }): void {
		this.userVisibles[event.userId.toString()] = event.visible;
	}

	getVisible(userId: number): boolean {
		return this.userVisibles[userId.toString()] ?? false;
	}

	getReportResponsible(rawData: UserRaw[]): void {
		const now = new Date();
		const period = `${now.getFullYear()}-${(now.getMonth() + 1).toString().padStart(2, '0')}-01`;
		this.http.get<unknown[]>(`${KPI_REPORT_RESPONSIBLE_URL}?period=${period}`).subscribe({
			next: resp => {
				this.reportResponsible = Array.isArray(resp) ? resp : [];
				this.rebuildData(rawData);
			},
			error: () => {
				this.rebuildData(rawData);
			},
		});
	}

	getData(): void {
		const headers = new HttpHeaders({ 'Content-Type': 'application/json' });
		this.http
			.post<SiteApiResponse<UserRaw[]>>(`${this.baseUri}/stat-monitor/all`, null, {
				headers,
			})
			.subscribe({
				next: res => {
					this.rawData = res.response.data ?? [];
					this.getReportResponsible(this.rawData);
				},
				error: () => {
					this.rawData = [];
					this.rebuildData([]);
				},
			});
	}
}
