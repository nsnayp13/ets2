import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Period } from '@ets/types/ts';
import { RealizationsTableComponent } from '../../../../components/admin/realizations-table/realizations-table.component';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { ClientPanelComponent } from '../../../../components/admin/client-panel/client-panel.component';

@Component({
	selector: 'ets-realizations-page',
	standalone: true,
	imports: [CommonModule, RealizationsTableComponent],
	templateUrl: './realizations-page.component.html',
	styleUrls: ['./realizations-page.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RealizationsPageComponent {
	private popupDynamicLayout = inject(PopupDynamicLayoutService);

	period = Period.THIS_MONTH;
	readonly tableName = 'realizations';

	openClientDialog(clientId: number): void {
		if (clientId == null) return;
		this.popupDynamicLayout.addPopup(
			ClientPanelComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '1000px',
				height: '90vh',
			},
			{ clientId },
		);
	}
}
