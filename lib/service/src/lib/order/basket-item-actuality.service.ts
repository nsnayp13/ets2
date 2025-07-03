import { Injectable } from '@nestjs/common';

@Injectable()
export class BasketItemActualityService {
	/**
	 * Проверяет, актуальна ли позиция в корзине (меньше 24 часов)
	 */
	isActual(dateCreate?: Date): boolean {
		if (!dateCreate) return false;
		const now = new Date();
		return now.getTime() - new Date(dateCreate).getTime() < 24 * 60 * 60 * 1000;
	}

	/**
	 * Округляет количество до кратности multQty, остаток добавляет, если он меньше кратности
	 */
	getFinalQty(qty: number, multQty: number): number {
		if (qty >= multQty) {
			const mainPart = Math.floor(qty / multQty) * multQty;
			const rest = qty % multQty;
			return mainPart + (rest > 0 ? rest : 0);
		}
		return qty;
	}
}
