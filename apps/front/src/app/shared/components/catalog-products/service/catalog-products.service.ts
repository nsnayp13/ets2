import { Injectable } from '@angular/core';

@Injectable({
	providedIn: 'root',
})
export class CatalogProductsService {
	/** Возвращает URL изображения каталожного продукта по имени/идентификатору */
	getImageUrl(nameOrId: string | number): string {
		return `assets/images/catalogproduct/${nameOrId}.jpg`;
	}
}
