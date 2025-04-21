// __fileName__.component.ts
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ContactsComp2Facade } from './services/contacts-comp2.facade';
import { ContactsComp2UseCase } from './services/contacts-comp2.use-case';
import { ContactsComp2Store } from './contacts-comp2.store';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contacts-comp2',
	imports: [CommonModule],
	providers: [ContactsComp2Store, ContactsComp2Facade, ContactsComp2UseCase],
	templateUrl: './contacts-comp2.component.html',
	styleUrls: ['./contacts-comp2.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class ContactsComp2Component {
	readonly facade = inject(ContactsComp2Facade);
	readonly items$ = this.facade.items$;
	readonly ContactsComp2$ = this.facade.getContactsComp2$(); //graphql

	ngOnInit() {
		this.facade.load(); // загружаем данные из стора
		this.facade.loadContactsComp2(); // загружаем данные из потока

		this.ContactsComp2$.subscribe((ContactsComp2: any) => {
			console.log('ContactsComp2$ component', ContactsComp2);
		});
	}
}
