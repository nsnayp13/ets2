import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AccountLeadPanelComponent } from '../../../components/admin/account-lead-panel/account-lead-panel.component';

@Component({
	selector: 'ets-account-lead-page',
	standalone: true,
	imports: [CommonModule, AccountLeadPanelComponent],
	template: `
		<div class="h-screen w-full">
			<ets-account-lead-panel [leadId]="leadId()"></ets-account-lead-panel>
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
export class AccountLeadPageComponent implements OnInit {
	private route = inject(ActivatedRoute);
	private router = inject(Router);

	/** Id лида из URL (admin/account-lead/:id) */
	leadId = signal<number | null>(null);

	ngOnInit(): void {
		this.route.paramMap.subscribe(params => {
			const idParam = params.get('id');
			if (idParam) {
				const id = parseInt(idParam, 10);
				if (!isNaN(id)) {
					this.leadId.set(id);
					// TODO: загрузить модель по id (getAccountOrphan) и передать в panel.setModel(...)
				} else {
					this.router.navigate(['/admin']);
				}
			} else {
				this.leadId.set(null);
			}
		});
	}
}
