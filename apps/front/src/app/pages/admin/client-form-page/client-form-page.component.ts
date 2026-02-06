import { Component, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ClientPanelComponent } from '../../../components/admin/client-panel/client-panel.component';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-client-form-page',
	standalone: true,
	imports: [CommonModule, ClientPanelComponent],
	template: `
		<div class="h-screen w-full">
			<ets-client-panel [componentProps]="{ clientId: clientId }"></ets-client-panel>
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
export class ClientFormPageComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private router = inject(Router);

	public clientId = 0;

	ngOnInit() {
		this.route.paramMap.subscribe(params => {
			const idParam = params.get('id');
			if (idParam) {
				const id = parseInt(idParam, 10);
				if (!isNaN(id)) {
					this.clientId = id;
				} else {
					// Если ID невалидный, редиректим на список клиентов
					this.router.navigate(['/admin/clients']);
				}
			} else {
				// Если ID отсутствует, редиректим на список клиентов
				this.router.navigate(['/admin/clients']);
			}
		});
	}
}
