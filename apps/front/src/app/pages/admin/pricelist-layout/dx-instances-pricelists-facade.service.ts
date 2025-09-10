import { Injectable } from '@angular/core';
import { ChangeData } from '@ets/types';
import { PricelistFacade } from './pricelist-facade';
import moment from 'moment';
import { tap, BehaviorSubject } from 'rxjs';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

@Injectable({
	providedIn: 'root',
})
export class DxInstancesPricelistsFacadeService {
	private instance: Any | undefined;
	private isLoading = false;
	private editRowKey?: null = null;

	constructor(private clientsFacade: PricelistFacade) {}

	configureGrid(gridInstance: Any, dataGrid: BehaviorSubject<Any[]>) {
		if (!gridInstance) {
			return;
		}

		this.instance = gridInstance.detail.component;

		this.instance?.option({
			allowColumnResizing: true,
			repaintChangesOnly: true,
			searchPanel: {
				visible: true,
				highlightCaseSensitive: false, // Не учитывать регистр
				width: 240, // Ширина панели
			},
			headerFilter: {
				visible: true, // Включаем header фильтры
				allowSearch: true, // Разрешаем поиск по фильтрам
			},
			filterRow: {
				visible: true, // Показываем строку фильтра под заголовками
				applyFilter: 'auto', // Автоматическое применение фильтра
			},
			scrolling: {
				mode: 'virtual', // Включаем виртуальный скролл
			},
			onSaving: (e: Any) => this.onSaving(e),
			// Добавляем панель total с count по id
			summary: {
				totalItems: [
					{
						column: 'id',
						summaryType: 'count',
						displayFormat: 'Всего: {0}',
					},
				],
			},
		});

		// this.instance.option('editing', {
		// 	mode: 'row',
		// 	allowUpdating: false,
		// 	allowColumnReordering: true,
		// 	allowDeleting: false,
		// } as Partial<DxGridOptions>);

		// Обновленные колонки для данных из Hasura
		this.instance.option('columns', [
			{ dataField: 'id', caption: 'ID', dataType: 'number' },
			{ dataField: 'name', caption: 'Название продукта' },
			{
				dataField: 'partner.title',
				caption: 'Партнер',
				allowEditing: false,
			},
			{ dataField: 'price_code1c', caption: 'Код 1С' },
			{ dataField: 'status', caption: 'Статус' },
			{
				dataField: 'update_days',
				caption: 'Дни обновления',
				dataType: 'number',
			},
			{
				dataField: 'delivery_days',
				caption: 'Дни доставки',
				dataType: 'number',
			},
			{
				dataField: 'multiplicity_sale_template_id',
				caption: 'ID шаблона мультипликативности',
				dataType: 'number',
			},
			{
				dataField: 'currency_value',
				caption: 'Курс валюты',
				dataType: 'number',
			},
			{
				dataField: 'currency_id',
				caption: 'ID валюты',
				dataType: 'number',
			},
			{
				dataField: 'type',
				caption: 'Тип',
			},
		]);

		// Подписываемся на изменения данных из Hasura
		dataGrid
			.pipe(
				tap(data => {
					this.instance.option('dataSource', data);
				}),
			)
			.subscribe();

		this.instance?.repaint();
	}

	onSaving(e: Any) {
		const change: ChangeData = e?.changes[0];

		if (change) {
			e.cancel = true;
			e.promise = this.processSaving(change);
		}
	}

	private async processSaving(change: Any) {
		this.isLoading = true;

		try {
			if (change.type == 'update') {
				if (change.data) {
					// Здесь
				}
			}

			this.editRowKey = null;
		} finally {
			this.isLoading = false;
		}
	}

	generateDates(): string[] {
		const dates: string[] = []; // Массив для хранения дат
		const currentDate = moment().startOf('month'); // Текущая дата с днем 01

		// Генерация дат от -6 месяцев до +1 месяца
		for (let i = -6; i <= 1; i++) {
			const date = currentDate.clone().add(i, 'months').format('YYYY-MM-DD'); // Добавляем i месяцев и форматируем
			dates.push(date); // Добавляем дату в массив
		}

		return dates;
	}

	configureSelectBox(sbInstance: Any) {
		if (!sbInstance) {
			return;
		}

		this.instance = sbInstance.detail.component;

		this.instance?.option({
			placeholder: `${this.clientsFacade.getCurrentMonth().detail}`,
			onValueChanged: (e: Any) => this.selectionChanged(e),
		});

		this.instance.option('dataSource', this.generateDates());
		this.instance?.repaint();
	}

	private selectionChanged(e: Any) {
		if (e.selectedItem !== null) {
			this.clientsFacade.getClientsByDate(e.value);
		}
	}
}
