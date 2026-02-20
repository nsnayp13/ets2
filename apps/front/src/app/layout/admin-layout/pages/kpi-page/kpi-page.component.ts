import { Component } from '@angular/core';
import { StatMonitorComponent } from './stat-monitor/stat-monitor.component';

/**
 * Страница KPI (StatMonitor) — изолированный компонент из старого проекта etsgroup9.
 * Маршрут: old-layout/kpi
 */
@Component({
	selector: 'ets-kpi-page',
	standalone: true,
	imports: [StatMonitorComponent],
	template: `
		<div class="kpi-page"><ets-stat-monitor /></div>
	`,
	styles: [
		`
			.kpi-page {
				width: 100%;
				min-height: 100vh;
			}
		`,
	],
})
export class KpiPageComponent {}
