import { Injectable } from '@angular/core';
import { DxGridOptions } from '@app/core/interfaces/dev-extreme';
import { ChangeData } from '@ets/types';
import { ClientsFacade } from '@app/pages/admin/clients/clients-facade';
import moment from 'moment';
import { tap } from 'rxjs';

@Injectable({
	providedIn: 'root',
})
export class DxInstancesClientsFacadeService {
	private instance: any | undefined;
	private isLoading = false;
	private editRowKey?: null = null;

	constructor(private clientsFacade: ClientsFacade) {}

	configureGrid(gridInstance: any, dataGrid: any) {
		if (!gridInstance) {
			console.error('Grid instance is not available');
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
			onSaving: (e: any) => this.onSaving(e),
		});

		this.instance.option('editing', {
			mode: 'row',
			allowUpdating: true,
			allowColumnReordering: true,
			allowDeleting: false,
		} as Partial<DxGridOptions>);

		this.instance.option('columns', [
			{ dataField: 'id', caption: 'id' },
			{ dataField: 'user', caption: 'Сотрудник' },
			{
				dataField: 'clientsNewPlan',
				caption: 'Кол-во новых клиентов',
				dataType: 'number',
			},
			{
				dataField: 'clientsNewWithPotentialPlan',
				caption: 'Кол-во новых клиентов с уст потенциалом',
				dataType: 'number',
			},
			{ dataField: 'meetingsPlan', caption: 'Кол-во встреч', dataType: 'number' },
			{
				dataField: 'callsClientsFDMPlan',
				caption: 'Кол-во обзвоненных текущих клиентов - кроме новых',
				dataType: 'number',
			},
			{
				dataField: 'callsClientsNewPlan',
				caption: 'Кол-во обзвоненных новых клиентов',
				dataType: 'number',
			},
			{
				dataField: 'realizationClientsNewPlan',
				caption: 'Кол-во новых клиентов с реализациями',
				dataType: 'number',
			},
			{
				dataField: 'realizationClientsNewSumPlan',
				caption: 'Сумма продаж новым клиентам руб',
				dataType: 'number',
			},
			{
				dataField: 'potentialPositivePlan',
				caption: 'Прирост потенциала руб',
				dataType: 'number',
			},
			{
				dataField: 'potentialNegativePlan',
				caption: 'Убывание потенциала руб',
				dataType: 'number',
			},
			{
				dataField: 'potentialFillPlan',
				caption: 'Соответствие план потенциал - %',
				dataType: 'number',
			},
		]);

		dataGrid
			.pipe(
				tap(client => {
					this.instance.option('dataSource', client);
				}),
			)
			.subscribe();

		this.instance?.repaint();
	}

	onSaving(e: any) {
		const change: ChangeData = e?.changes[0];

		if (change) {
			e.cancel = true;
			e.promise = this.processSaving(change);
		}
	}

	private async processSaving(change: any) {
		this.isLoading = true;

		try {
			if (change.type == 'update') {
				if (change.data) {
					this.clientsFacade.updateClient(change.key.id, change.data);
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

	configureSelectBox(sbInstance: any) {
		if (!sbInstance) {
			console.error('Grid instance is not available');
			return;
		}

		this.instance = sbInstance.detail.component;

		this.instance?.option({
			placeholder: `${this.clientsFacade.getCurrentMonth().detail}`,
			onValueChanged: (e: any) => this.selectionChanged(e),
		});

		this.instance.option('dataSource', this.generateDates());
		this.instance?.repaint();
	}

	private selectionChanged(e: any) {
		if (e.selectedItem !== null) {
			this.clientsFacade.getClientsByDate(e.value);
		}
	}
}
