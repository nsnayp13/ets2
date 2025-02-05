import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';
import { AsyncPipe } from '@angular/common';

@Component({
	selector: 'ets-clients',
	imports: [AsyncPipe],
	templateUrl: './clients.component.html',
	styleUrl: './clients.component.scss',
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	host: { ngSkipHydration: 'true' },
})
export class ClientsComponent {}
