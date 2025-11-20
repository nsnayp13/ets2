import { Injectable } from '@angular/core';
import { Resolve, ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { Observable, of } from 'rxjs';

// Интерфейс для данных продукта
export interface ProductData {
	brand: string;
	article: string;
	name?: string;
	// Добавьте другие поля по необходимости
}

@Injectable({ providedIn: 'root' })
export class ProductResolver implements Resolve<ProductData> {
	resolve(route: ActivatedRouteSnapshot, _state: RouterStateSnapshot): Observable<ProductData> {
		const brand = route.params['brand'] as string;
		const article = route.params['article'] as string;

		// TODO: Реализовать загрузку данных продукта через сервис или GraphQL
		// Пока возвращаем базовые данные из параметров роута
		return of({
			brand,
			article,
		});
	}
}
