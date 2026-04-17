import { inject, Injectable } from '@angular/core';
import { Apollo } from 'apollo-angular';
import type { Observable } from 'rxjs';
import { of } from 'rxjs';
import { catchError, distinctUntilChanged, map, switchMap } from 'rxjs/operators';

import {
	buildManagerDashboardPageVariables,
	MANAGER_DASHBOARD_PAGE_DATA,
	type ManagerDashboardPageQueryData,
} from './manager-dashboard-page.query';

export type ManagerDashboardPageLoadState = {
	loading: boolean;
	error: string | null;
	data: ManagerDashboardPageQueryData | null;
};

@Injectable()
export class ManagerDashboardPageDataService {
	private readonly apollo = inject(Apollo);

	/**
	 * Подписка на данные дашборда по числовому userId.
	 * Пустой `managerSalesPlanSnapshots` — валидный ответ; шапка может опереться на `user`.
	 */
	watchByUserId(userId$: Observable<number | null>): Observable<ManagerDashboardPageLoadState> {
		return userId$.pipe(
			distinctUntilChanged(),
			switchMap(userId => {
				if (userId == null || !Number.isFinite(userId) || userId <= 0) {
					return of<ManagerDashboardPageLoadState>({
						loading: false,
						error: null,
						data: null,
					});
				}
				const variables = buildManagerDashboardPageVariables(userId);
				return this.apollo
					.watchQuery<ManagerDashboardPageQueryData>({
						query: MANAGER_DASHBOARD_PAGE_DATA,
						variables,
						fetchPolicy: 'network-only',
						/** Свежие `lastActive` и отгрузки за текущий календарный день. */
						pollInterval: 60_000,
					})
					.valueChanges.pipe(
						map(r => {
							const gqlMsg = r.error?.message;
							return {
								loading: r.loading,
								error: gqlMsg ?? null,
								data: (r.data ?? null) as ManagerDashboardPageQueryData | null,
							} satisfies ManagerDashboardPageLoadState;
						}),
						catchError((err: { message?: string }) =>
							of<ManagerDashboardPageLoadState>({
								loading: false,
								error: err?.message ?? 'Ошибка загрузки дашборда',
								data: null,
							}),
						),
					);
			}),
		);
	}
}
