import { Injectable } from '@angular/core';
import { DxGridOptions } from '@app/core/interfaces/dev-extreme';
import { tap } from 'rxjs';
import { UserExtFacade } from '@app/pages/admin/user-ext/user-ext-facade';

@Injectable({
	providedIn: 'root',
})
export class DxInstancesUserExtFacadeService {
	private instance: any | undefined;
	private userData: any | undefined;
	private callProviderData: any | undefined;

	constructor(private userExtFacade: UserExtFacade) {
		this.userExtFacade.userData$.subscribe(users => {
			this.userData = users;
		});

		this.userExtFacade.callProviderData$.subscribe(users => {
			this.callProviderData = users;
		});
	}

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
				highlightCaseSensitive: false,
				width: 240,
			},
			onSaving: (e: any) => this.onSaving(e),
		});

		this.instance.option('editing', {
			mode: 'row',
			allowUpdating: true,
			allowColumnReordering: true,
			allowDeleting: true,
			allowAdding: true,
		} as Partial<DxGridOptions>);

		this.instance.option('columns', [
			{
				dataField: 'id',
				caption: 'id',
				width: 160,
			},
			{
				dataField: 'userId',
				caption: 'Пользователь',
				lookup: {
					dataSource: this.userData,
					valueExpr: 'id',
					displayExpr: 'name',
				},
			},
			{
				dataField: 'providerId',
				caption: 'Провайдер',
				dataType: 'number',
				lookup: {
					dataSource: this.callProviderData,
					valueExpr: 'id',
					displayExpr: 'name',
				},
			},
			{
				dataField: 'ext',
				caption: 'Расширенный',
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

	private onSaving(e: any) {
		this.userExtFacade.onSaving(e);
	}
}
