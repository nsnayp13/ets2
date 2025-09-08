import { Injectable, inject } from '@angular/core';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { OffersStore } from '../../../signal-store/offers.signal-store';
import { OemUrlService } from '../../../../pages/site/offers-page/services/oem-url.service';

@Injectable({ providedIn: 'root' })
export class HeaderFacade {
	private readonly notificationToastService = inject(NotificationToastService);
	private readonly offersStore = inject(OffersStore);
	private readonly oemUrlService = inject(OemUrlService);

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
		const oemCode = this.oemUrlService.extractOemCodeFromUrl();
		if (oemCode) {
			this.offersStore.searchByOem(oemCode);
			return;
		}
		this.showSearchRequiredToast();
	}
}
