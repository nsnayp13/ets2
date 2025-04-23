// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { ContactsSigFacade } from './services/contacts-sig.facade';
import { ContactsSigUseCase } from './services/contacts-sig.use-case';
import { ContactsSigStore } from './contacts-sig.store';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contacts-sig',
	imports: [CommonModule],
	providers: [ContactsSigStore, ContactsSigFacade, ContactsSigUseCase],
	templateUrl: './contacts-sig.component.html',
	styleUrls: ['./contacts-sig.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsSigComponent implements OnInit {
	readonly facade = inject(ContactsSigFacade);
	readonly items$ = this.facade.items; // Элементы из стора (сигналы)
	readonly ContactsSigSignal$ = this.facade.ContactsSigSignal(); //graphql
	readonly ContactsSig$ = this.facade.getContactsSig$(); //graphql

	ngOnInit() {
		this.facade.create('1'); // Добавляем в стор
		this.facade.load(); // Загружаем из стора
		this.facade.loadContactsSig(); // загружаем данные из потока

		// console.log("items$", this.items$);
		// console.log("ContactsSig$", this.ContactsSig$);
		console.log('ContactsSigSignal$', this.ContactsSigSignal$);

		// Partner
		this.ContactsSig$.subscribe((value_ContactsSig: any) => {
			console.log('ContactsSig$ component', value_ContactsSig);
		});
	}
}
