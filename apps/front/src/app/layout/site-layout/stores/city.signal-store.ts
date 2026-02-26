import { inject } from '@angular/core';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withDevtools } from '@angular-architects/ngrx-toolkit';
import type { DepartmentSite } from '../services/city-detection.service';
import { CityDetectionService } from '../services/city-detection.service';

export interface CityState {
	/** Текущее выбранное подразделение (город) */
	currentDepartment: DepartmentSite | null;
	/** Список подразделений для выбора */
	departments: DepartmentSite[];
	/** Идёт ли определение города */
	detecting: boolean;
	/** Показать ли модалку подтверждения «Ваш город: X?» (только да/нет) */
	showCityPopup: boolean;
	/** Открыть поповер выбора города в плашке (выбор только в плашке, не в модалке) */
	openPlaquePopover: boolean;
}

export const CitySignalStore = signalStore(
	{ providedIn: 'root' },
	withState<CityState>({
		currentDepartment: null,
		departments: [],
		detecting: false,
		showCityPopup: false,
		openPlaquePopover: false,
	}),
	withDevtools('CitySignalStore'),
	withMethods(store => {
		const cityDetection = inject(CityDetectionService);
		return {
			setCurrentDepartment(d: DepartmentSite | null) {
				patchState(store, { currentDepartment: d });
				if (d) cityDetection.setStoredDepartmentId(d.id);
				else cityDetection.setStoredDepartmentId(null);
			},
			setDepartments(list: DepartmentSite[]) {
				patchState(store, { departments: list });
			},
			setDetecting(v: boolean) {
				patchState(store, { detecting: v });
			},
			setShowCityPopup(v: boolean) {
				patchState(store, { showCityPopup: v });
			},
			setOpenPlaquePopover(v: boolean) {
				patchState(store, { openPlaquePopover: v });
			},
			async loadAndDetect() {
				let list: DepartmentSite[] = [];
				try {
					list = await cityDetection.loadDepartments();
				} catch {
					// Оставляем пустой список, ниже откроем модалку для ручного выбора
				}
				patchState(store, { departments: list });
				const storedId = cityDetection.getStoredDepartmentId();
				if (storedId != null && list.length > 0) {
					const found = list.find(d => d.id === storedId);
					if (found) {
						patchState(store, { currentDepartment: found, showCityPopup: false });
						return;
					}
				}
				patchState(store, { detecting: true });
				const DETECT_TIMEOUT_MS = 12_000; // не зависать дольше — показываем окно выбора
				const withTimeout = <T>(p: Promise<T>): Promise<T | null> =>
					Promise.race([
						p,
						new Promise<null>(r => setTimeout(() => r(null), DETECT_TIMEOUT_MS)),
					]);
				try {
					let cityName: string | null = await withTimeout(cityDetection.detectByBrowser());
					if (!cityName) cityName = await withTimeout(cityDetection.detectByIp());
					const matched = cityName ? cityDetection.matchDepartmentByCityName(list, cityName) : null;
					const department =
						cityName !== null ? (matched ?? list[0] ?? null) : null;
					if (department) {
						cityDetection.setStoredDepartmentId(department.id);
						// Город определился — показываем модалку подтверждения «Ваш город: X?»
						patchState(store, {
							currentDepartment: department,
							detecting: false,
							showCityPopup: true,
							openPlaquePopover: false,
						});
					} else {
						// Город не определился — выбор только в плашке (открываем поповер плашки)
						patchState(store, {
							currentDepartment: null,
							detecting: false,
							showCityPopup: false,
							openPlaquePopover: true,
						});
					}
				} finally {
					patchState(store, { detecting: false });
				}
			},
			/** Только загрузить список подразделений (без смены города и модалки). Для повторной загрузки в плашке. */
			async loadDepartmentsOnly() {
				patchState(store, { detecting: true });
				const list = await cityDetection.loadDepartments();
				patchState(store, { departments: list, detecting: false });
			},
		};
	}),
);
