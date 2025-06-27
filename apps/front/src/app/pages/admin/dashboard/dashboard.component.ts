import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BarChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { WebsocketService } from './websocket.service';
import { NgxEchartsModule } from 'ngx-echarts';
import type { ComposeOption } from 'echarts/core';
import type { BarSeriesOption } from 'echarts/charts';
import type {
	GridComponentOption,
	LegendComponentOption,
	TooltipComponentOption,
} from 'echarts/components';

// ComposeOption позволяет типизировать опции для нескольких типов графиков и компонентов
export type DashboardChartOption = ComposeOption<
	BarSeriesOption | GridComponentOption | LegendComponentOption | TooltipComponentOption
>;

@Component({
	selector: 'ets-dashboard',
	imports: [CommonModule, NgxEchartsModule],
	templateUrl: './dashboard.component.html',
	styleUrl: './dashboard.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
	message = '';

	readonly echartsExtentions: Array<unknown>;
	echartsOptions: DashboardChartOption;
	updateOptions: Partial<DashboardChartOption>;

	constructor(private wsService: WebsocketService) {
		this.echartsExtentions = [BarChart, TooltipComponent, GridComponent, LegendComponent];
	}

	ngOnInit() {
		// Подписка на входящие сообщения
		this.wsService.onMessage().subscribe(data => {
			// console.log('Получено сообщение от сервера:', data);

			this.updateOptions = {
				// xAxis: { data: data.map((d: any) => d.name) },
				// series: [{ data: data.map((d: any) => d.value) }],
				series: [{ data: data }],
			};

			// console.log('updateOptions', this.updateOptions);
		});

		// Отправляем сообщение на сервер сразу после подключения
		// this.wsService.sendMessage('Send mes server!');

		this.echartsOptions = {
			xAxis: {
				type: 'category',
				data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
			},
			yAxis: {
				type: 'value',
			},
			series: [
				{
					data: [0, 0, 0, 0, 0, 0, 0],
					type: 'line',
				},
			],
		};
	}

	send() {
		this.wsService.sendMessage('Test ws, sent to serve!');
	}
}
