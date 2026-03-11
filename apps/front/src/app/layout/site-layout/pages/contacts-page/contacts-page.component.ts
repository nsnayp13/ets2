import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WarehousesSectionComponent } from '../../components/warehouses-section/warehouses-section.component';
import { SiteNavComponent } from '../../components/site-nav/site-nav.component';

const HERO_BG = 'assets/images/main/warehouse.jpg';

@Component({
	selector: 'app-contacts-page',
	standalone: true,
	imports: [CommonModule, WarehousesSectionComponent, SiteNavComponent],
	template: `
		<!-- Hero: тот же фон, что на главной -->
		<section
			class="w-screen relative left-1/2 flex min-h-[500px] max-w-none -translate-x-1/2 flex-col items-center justify-center py-8 overflow-hidden"
		>
			<div
				class="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat blur-[0px]"
				[style.background-image]="'url(' + heroBgImage + ')'"
			></div>
			<div class="absolute inset-0 z-1 bg-black/50"></div>
		</section>

		<div id="contacts" class="relative z-10 -mt-[500px] mx-auto max-w-7xl space-y-10 py-10">
			<ets-site-nav></ets-site-nav>

			

			<!-- Склады по всей России -->
			<ets-warehouses-section></ets-warehouses-section>
		</div>
	`,
})
export class ContactsPageComponent {
	readonly heroBgImage = HERO_BG;
}
