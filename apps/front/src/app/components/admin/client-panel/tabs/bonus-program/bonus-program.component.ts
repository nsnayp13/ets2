import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BonusProgramCompanyComponent } from './bonus-program-company/bonus-program-company.component';
import { BonusProgramOzonComponent } from './bonus-program-ozon/bonus-program-ozon.component';

@Component({
	selector: 'ets-bonus-program',
	standalone: true,
	imports: [CommonModule, BonusProgramCompanyComponent, BonusProgramOzonComponent],
	templateUrl: './bonus-program.component.html',
	styleUrls: ['./bonus-program.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BonusProgramComponent {
	@Input() companyId: number | null = null;
	@Input() clientId: number | null = null;
}
