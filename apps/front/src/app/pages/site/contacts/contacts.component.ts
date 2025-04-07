import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ContactsTabsComponent } from '@app/shared/modules/contacts-tabs/contacts-tabs.component';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule, ContactsTabsComponent],
	templateUrl: './contacts.component.html',
	styleUrl: './contacts.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsComponent {}
