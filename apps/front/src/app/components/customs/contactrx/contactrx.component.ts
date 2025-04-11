// __fileName__.component.ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ContactrxFacade } from './services/contactrx.facade';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contactrx',
	imports: [CommonModule],
	templateUrl: './contactrx.component.html',
	styleUrls: ['./contactrx.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactrxComponent {
	data$ = this.facade.contactrxDataEntities$;

	constructor(private facade: ContactrxFacade) {}

	ngOnInit() {
		this.facade.getContactrxData();
		console.log('из компонента getAll', this.facade.getContactrxData());

		console.log('nameEndpoint: department');
	}
}
