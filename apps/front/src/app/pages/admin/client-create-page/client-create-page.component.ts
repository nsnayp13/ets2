import { Component } from '@angular/core';
import { ClientCreateWizardComponent } from '../../../components/admin/client-panel/client-create-wizard/client-create-wizard.component';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-client-create-page',
	standalone: true,
	imports: [CommonModule, ClientCreateWizardComponent],
	template: `
		<div class="h-screen w-full">
			<ets-client-create-wizard></ets-client-create-wizard>
		</div>
	`,
	styles: [
		`
			:host {
				display: block;
				width: 100%;
				height: 100vh;
			}
		`,
	],
})
export class ClientCreatePageComponent {}
