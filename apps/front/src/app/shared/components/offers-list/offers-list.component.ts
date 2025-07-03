import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgForOf, NgIf, CurrencyPipe, DecimalPipe } from '@angular/common';

/**
 * Модель предложения для правой панели
 */
export interface Offer {
	id: string | number;
	logo?: string;
	brand?: string;
	partNumber: string;
	name: string;
	location: string; // Например: "187 Москва"
	qty: number; // Количество
	weight: number; // Вес в кг
	price: number; // Цена в рублях
	available: boolean;
	imagesCount?: number; // Количество изображений (для дополнительных предложений)
}

@Component({
	selector: 'ets-offers-list',
	imports: [NgForOf, NgIf, NgClass, CurrencyPipe, DecimalPipe],
	templateUrl: './offers-list.component.html',
	styleUrl: './offers-list.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class OffersListComponent {
	/** Список предложений */
	@Input({ required: true }) offers: Offer[] = [];

	/** Показывать ли все предложения */
	public showAll = false;

	/** Скрыть/показать остальные предложения */
	public toggleShowAll(): void {
		this.showAll = true;
	}

	/** Возвращает видимые предложения */
	public get visibleOffers(): Offer[] {
		return this.showAll ? this.offers : this.offers.slice(0, 1);
	}

	/** Количество скрытых предложений */
	public get hiddenCount(): number {
		return Math.max(0, this.offers.length - 1);
	}
}
