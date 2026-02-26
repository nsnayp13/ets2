import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';
import { ButtonModule } from 'primeng/button';
import { CitySignalStore } from '../../../layout/site-layout/stores';

/**
 * Модальное окно только для подтверждения города «Ваш город: X?».
 * Выбор города из списка — только в плашке в шапке (поповер).
 */
@Component({
	selector: 'ets-city-modal',
	standalone: true,
	imports: [CommonModule, DialogModule, ButtonModule],
	template: `
		<p-dialog
			[visible]="store.showCityPopup()"
			[modal]="true"
			[closable]="true"
			[draggable]="false"
			[resizable]="false"
			[style]="{ width: '90vw', maxWidth: '420px' }"
			[contentStyle]="{ padding: '1.5rem' }"
			styleClass="city-confirm-dialog"
			(visibleChange)="onVisibleChange($event)"
			(onHide)="onHide()"
		>
			<ng-template pTemplate="header">
				<span class="text-lg font-semibold">Ваш город</span>
			</ng-template>
			@if (store.detecting()) {
				<div class="py-4 text-center text-gray-500">Определяем ваш город...</div>
			} @else if (cityName) {
				<div class="py-2">
					<p class="text-gray-700 mb-4">
						Ваш город: <strong>{{ cityName }}</strong>?
					</p>
					<div class="flex flex-wrap gap-2">
						<button
							pButton
							label="Да, верно"
							icon="pi pi-check"
							class="p-button-primary"
							(click)="confirm()"
						></button>
						<button
							pButton
							label="Выбрать другой город"
							icon="pi pi-list"
							class="p-button-outlined"
							(click)="openChoiceInPlaque()"
						></button>
					</div>
				</div>
			}
		</p-dialog>
	`,
	styles: [
		`
			:host ::ng-deep .city-confirm-dialog .p-dialog-header {
				padding: 1rem 1.5rem;
			}
		`,
	],
})
export class CityModalComponent {
	readonly store = inject(CitySignalStore);

	get cityName(): string {
		const d = this.store.currentDepartment();
		return d ? (d.title ?? d.shortName ?? 'Город') : '';
	}

	/** Синхронизация с PrimeNG: при закрытии диалога (крестик, overlay) обновляем store. */
	onVisibleChange(visible: boolean): void {
		if (!visible) this.store.setShowCityPopup(false);
	}

	onHide(): void {
		this.store.setShowCityPopup(false);
	}

	confirm(): void {
		this.store.setShowCityPopup(false);
	}

	/** Закрыть модалку и открыть выбор города в плашке в шапке. */
	openChoiceInPlaque(): void {
		this.store.setShowCityPopup(false);
		this.store.setOpenPlaquePopover(true);
	}
}
