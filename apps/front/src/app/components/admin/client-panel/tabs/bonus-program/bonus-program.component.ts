import { ChangeDetectionStrategy, Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BonusProgramCompanyComponent } from './bonus-program-company/bonus-program-company.component';
import { BonusProgramOzonComponent } from './bonus-program-ozon/bonus-program-ozon.component';
import {
	ClientPanelPermissionsService,
	BONUS_PROGRAM_EDIT_RIGHT,
} from '../../services/client-panel-permissions.service';

@Component({
	selector: 'ets-bonus-program',
	standalone: true,
	imports: [CommonModule, BonusProgramCompanyComponent, BonusProgramOzonComponent],
	templateUrl: './bonus-program.component.html',
	styleUrls: ['./bonus-program.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusProgramComponent {
	private readonly permissions = inject(ClientPanelPermissionsService);

	@Input() companyId: number | null = null;
	@Input() clientId: number | null = null;

	/** Может редактировать бонусные программы (проверка права по ключу). */
	get canEdit(): boolean {
		return this.permissions.hasRight(BONUS_PROGRAM_EDIT_RIGHT);
	}
}
