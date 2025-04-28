// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { DxgridFacade } from './services/dxgrid.facade';
import { DxgridUseCase } from './services/dxgrid.use-case';
import { DxgridStore } from './dxgrid.store';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-dxgrid',
	imports: [CommonModule],
	providers: [DxgridStore, DxgridFacade, DxgridUseCase],
	templateUrl: './dxgrid.component.html',
	styleUrls: ['./dxgrid.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class DxgridComponent implements OnInit {
	readonly facade = inject(DxgridFacade);
	readonly items$ = this.facade.items; // Элементы из стора (сигналы)
	readonly DxgridSignal$ = this.facade.DxgridSignal(); //graphql
	readonly Dxgrid$ = this.facade.getDxgrid$(); //graphql

	ngOnInit() {
		this.facade.create('1'); // Добавляем в стор
		this.facade.load(); // Загружаем из стора
		this.facade.loadDxgrid(); // загружаем данные из потока

		// console.log("items$", this.items$);
		// console.log("Dxgrid$", this.Dxgrid$);
		console.log('DxgridSignal$', this.DxgridSignal$);

		// Partner
		this.Dxgrid$.subscribe((value_Dxgrid: any) => {
			console.log('Dxgrid$ component', value_Dxgrid);
		});
	}
}
