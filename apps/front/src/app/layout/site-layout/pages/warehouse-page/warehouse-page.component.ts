import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableModule } from 'primeng/table';
import { CardModule } from 'primeng/card';
import { CitySignalStore } from '../../stores';

export interface WarehouseRow {
	productName: string;
	sku: string;
	warehouseName: string;
	stock: number;
	price: number;
	departmentId: number;
}

/** Мок-данные по складам и остаткам в зависимости от подразделения (города) */
function buildMockRows(departmentId: number | null): WarehouseRow[] {
	const base = [
		{ productName: 'Тормозные колодки передние', sku: 'BRK-001', stock: 0, price: 0 },
		{ productName: 'Фильтр масляный', sku: 'FLT-002', stock: 0, price: 0 },
		{ productName: 'Свечи зажигания', sku: 'SPK-003', stock: 0, price: 0 },
		{ productName: 'Ремень ГРМ', sku: 'BLT-004', stock: 0, price: 0 },
		{ productName: 'Аккумулятор 60 Ач', sku: 'BAT-005', stock: 0, price: 0 },
	];
	const id = departmentId ?? 0;
	// Разные остатки и цены в зависимости от города (подразделения)
	const multiplier = (id % 3) + 1;
	return base.map((r, i) => ({
		...r,
		warehouseName: `Склад ${id}-${i + 1}`,
		stock: (i + 1) * 10 * multiplier + id,
		price: 1000 * (i + 1) + id * 100,
		departmentId: id,
	}));
}

@Component({
	selector: 'app-warehouse-page',
	standalone: true,
	imports: [CommonModule, TableModule, CardModule],
	template: `
		<div class="warehouse-page p-4">
			<p-card>
				<ng-template pTemplate="header">
					<div class="p-4 flex flex-wrap items-center justify-between gap-2">
						<h2 class="text-xl font-semibold m-0">Склад и остатки</h2>
						@if (store.currentDepartment(); as dept) {
							<span class="text-sm text-gray-600">
								Подразделение: {{ dept.title ?? dept.shortName ?? 'Город ' + dept.id }}
							</span>
						} @else {
							<span class="text-sm text-gray-500">Выберите город в шапке сайта</span>
						}
					</div>
				</ng-template>
				<p-table
					[value]="rows()"
					[scrollable]="true"
					styleClass="p-datatable-sm p-datatable-striped"
				>
					<ng-template pTemplate="header">
						<tr>
							<th>Товар</th>
							<th>Артикул</th>
							<th>Склад</th>
							<th>Остаток</th>
							<th>Цена, ₽</th>
						</tr>
					</ng-template>
					<ng-template pTemplate="body" let-row>
						<tr>
							<td>{{ row.productName }}</td>
							<td>{{ row.sku }}</td>
							<td>{{ row.warehouseName }}</td>
							<td>{{ row.stock }}</td>
							<td>{{ row.price }}</td>
						</tr>
					</ng-template>
					<ng-template pTemplate="emptymessage">
						<tr>
							<td colspan="5" class="text-center text-gray-500 py-4">
								Нет данных. Выберите подразделение (город) в шапке сайта.
							</td>
						</tr>
					</ng-template>
				</p-table>
			</p-card>
		</div>
	`,
	styles: [
		`
			.warehouse-page {
				max-width: 960px;
				margin: 0 auto;
			}
		`,
	],
})
export class WarehousePageComponent {
	readonly store = inject(CitySignalStore);

	/** Реактивные данные таблицы при смене города (подразделения) */
	readonly rows = computed<WarehouseRow[]>(() => {
		const dept = this.store.currentDepartment();
		return buildMockRows(dept?.id ?? null);
	});
}
