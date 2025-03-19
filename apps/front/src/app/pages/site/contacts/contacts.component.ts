import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contacts',
	imports: [CommonModule],
	templateUrl: './contacts.component.html',
	styleUrl: './contacts.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsComponent {}
