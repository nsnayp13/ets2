import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiDocExampleComponent, ApiDocExampleVar } from './api-doc-example.component';

/**
 * Документация внешнего API (перенос со старого фронта api13): правила подписи, методы, примеры fetch.
 * Ключи с сервера пока не подгружаются — только ручной ввод для примеров.
 */
@Component({
	selector: 'ets-api-doc-page',
	standalone: true,
	imports: [CommonModule, FormsModule, ApiDocExampleComponent],
	templateUrl: './api-doc-page.component.html',
	styleUrl: './api-doc-page.component.css',
})
export class ApiDocPageComponent {
	accessToken = '';
	secretKey = '';

	/** Стабильные ссылки для [vars], чтобы не дергать дочерние формы на каждом CD. */
	readonly varsExtFindByNumber: ApiDocExampleVar[] = [{ key: 'query', value: '1315202037' }];
	readonly varsExtGetOffers: ApiDocExampleVar[] = [{ key: 'key', value: '' }];
	readonly varsExtAddToBasket: ApiDocExampleVar[] = [
		{ key: 'offerKey', value: '' },
		{ key: 'qty', value: '1' },
	];
	readonly varsExtGetBasket: ApiDocExampleVar[] = [];
	readonly varsExtRemoveBasketItem: ApiDocExampleVar[] = [{ key: 'basketItemKey', value: '' }];
	readonly varsExtChangeQty: ApiDocExampleVar[] = [
		{ key: 'basketItemKey', value: '' },
		{ key: 'qty', value: '2' },
	];
}
