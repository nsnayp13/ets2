import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { AsyncPipe, NgIf } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TooltipModule } from 'primeng/tooltip';
import { RippleModule } from 'primeng/ripple';
import { ToggleSwitchModule } from 'primeng/toggleswitch';
import { FormsModule } from '@angular/forms';
import { DxDataGridExtendedComponent } from '../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { Splitter } from 'primeng/splitter';
import { Tab, TabList, TabPanel, TabPanels, Tabs } from 'primeng/tabs';
import { Card } from 'primeng/card';
import { Select } from 'primeng/select';

@Component({
	selector: 'ets-offer-request',
	imports: [
		AsyncPipe,
		NgIf,
		TableModule,
		ButtonModule,
		InputTextModule,
		TooltipModule,
		RippleModule,
		ToggleSwitchModule,
		FormsModule,
		DxDataGridExtendedComponent,
		Splitter,
		Tab,
		Tabs,
		TabList,
		TabPanels,
		TabPanel,
		Card,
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
