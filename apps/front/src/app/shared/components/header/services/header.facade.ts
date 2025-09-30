import { Injectable, inject, computed } from '@angular/core';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { OffersStore } from '../../../signal-store/offers.signal-store';
import { GetDataFromUrlService } from './get-data-from-url.service';

@Injectable({ providedIn: 'root' })
export class HeaderFacade {
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly offersStore = inject(OffersStore);
	private readonly getDataFromUrlService = inject(GetDataFromUrlService);

	// Реактивный OEM из URL
	public readonly oemFromUrl = computed(() =>
		this.getDataFromUrlService.extractFromUrl(/\/offers\/[^/]+\/([^/#?]+)/, 1),
	);

	/**
	 * Показать предупреждение о необходимости выполнить поиск
	 */
	showSearchRequiredToast(): void {
		this.notificationToastService.addToast(
			'Необходимо выполнить поиск продукта для просмотра предложений',
			'warning',
		);
	}

	/**
	 * Выполнить поиск по OEM, извлеченному из URL, иначе показать тост
	 */
	searchFromUrl(): void {
		const oemCode = this.oemFromUrl();
		if (oemCode) {
			this.offersStore.searchByOem(oemCode);
			return;
		}
		this.showSearchRequiredToast();
	}
}
