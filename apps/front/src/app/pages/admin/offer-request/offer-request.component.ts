import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { Apollo } from 'apollo-angular';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { Select } from 'primeng/select';

@Component({
	selector: 'ets-offer-request',
	imports: [
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
		ToggleSwitchModule,
		FormsModule,
		Select,
	],
	templateUrl: './offer-request.component.html',
	styleUrl: './offer-request.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OfferRequestComponent {
	private apollo = inject(Apollo);
}
