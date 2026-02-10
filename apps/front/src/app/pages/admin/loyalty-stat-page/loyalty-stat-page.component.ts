import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Button, ButtonModule } from 'primeng/button';
import { PopupDynamicLayoutService } from '@ui/components/popup-dynamic-layout/popup-dynamic-layout.service';
import { AddLoyaltyStatComponent } from '../../../components/admin/client-panel/loyalty-stat/add-loyalty-stat/add-loyalty-stat.component';

@Component({
	selector: 'ets-loyalty-stat-page',
	imports: [CommonModule, Button, ButtonModule],
	templateUrl: './loyalty-stat-page.component.html',
	styleUrl: './loyalty-stat-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoyaltyStatPageComponent {
	private popupDynamicLayoutService = inject(PopupDynamicLayoutService);

	/**
	 * Открывает форму для создания нового клиента
	 */
	addClientPopup() {
		this.popupDynamicLayoutService.addPopup(
			AddLoyaltyStatComponent,
			{
				hideOnOutsideClick: false,
				resizeEnabled: true,
				shading: false,
				width: '900px',
				height: '90vh',
				title: 'Добавление сувенира',
			},
			{},
		);
	}
}
