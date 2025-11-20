import { ChangeDetectionStrategy, Component, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import type { BarSeriesOption } from 'echarts/charts';
import { BarChart } from 'echarts/charts';
import type {
	GridComponentOption,
	LegendComponentOption,
	TooltipComponentOption,
} from 'echarts/components';
import {
	GridComponent,
	LegendComponent,
	TitleComponent,
	TooltipComponent,
} from 'echarts/components';
import { WebsocketService } from './websocket.service';
import { NgxEchartsModule } from 'ngx-echarts';
import type { ComposeOption } from 'echarts/core';
import { OrdersStore } from '../../site/orders-page/services/orders.signal-store';
import { OrdersService } from '../../site/orders-page/services/orders.service';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';

export type DashboardChartOption = ComposeOption<
	BarSeriesOption | GridComponentOption | LegendComponentOption | TooltipComponentOption
>;

@Component({
	selector: 'ets-dashboard',
	imports: [CommonModule, NgxEchartsModule, HeadlineComponent],
	templateUrl: './dashboard.component.html',
	styleUrl: './dashboard.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardComponent implements OnInit {
	message = '';

	readonly echartsExtentions: Array<unknown>;
	echartsOptions!: DashboardChartOption;
	updateOptions!: Partial<DashboardChartOption>;

	ordersStore = inject(OrdersStore);
	ordersService = inject(OrdersService);
	ordersCount = computed(() => this.ordersStore.orders().length);

	private wsService = inject(WebsocketService);

	constructor() {
		this.echartsExtentions = [
			BarChart,
			TooltipComponent,
			GridComponent,
			LegendComponent,
			TitleComponent,
		];
	}

	ngOnInit() {
		this.ordersService.initQuery();
		this.wsService.onMessage().subscribe(data => {
			this.updateOptions = {
				series: [{ data: data }],
			};
		});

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
					type: 'bar',
				},
			],
		};
	}

	send() {
		this.wsService.sendMessage('Test ws, sent to serve!');
	}
}
