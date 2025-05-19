import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-contacts-page',
	imports: [CommonModule],
	templateUrl: './contacts-page.component.html',
	styleUrl: './contacts-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsPageComponent {}
