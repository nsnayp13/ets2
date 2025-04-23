// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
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
export class ContactsSigComponent {
	readonly facade = inject(ContactsSigFacade);
	readonly items$ = this.facade.items;
	readonly ContactsSig$ = this.facade.ContactsSig(); //graphql

	ngOnInit() {
		this.facade.load(); // загружаем данные из стора
		this.facade.loadContactsSig(); // загружаем данные из потока

		/*this.ContactsSig$.subscribe((ContactsSig: Partner[]) => { console.log('ContactsSig$ component', ContactsSig)})*/
	}
}
