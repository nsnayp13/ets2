import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	OnChanges,
	OnInit,
	Output,
	SimpleChanges,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ProductHitHistory, ProductSearch } from '@common/back-gql/graphql';
import { BehaviorSubject, distinctUntilChanged, Observable } from 'rxjs';
import { take } from 'rxjs/operators';
import { CircleStatusComponent } from '../../circle-status/circle-status.component';
import { Router } from '@angular/router';
import { TruncateTextDirective } from '../../../../../../shared/src/lib/directives/truncate-text.directive';

@Component({
	selector: 'lib-search-input-history',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		LucideAngularModule,
		TruncateTextDirective,
		CircleStatusComponent,
	],
	templateUrl: './search-input-history.component.html',
	styleUrl: './search-input-history.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputHistoryComponent implements OnChanges, OnInit {
	searchControl = new FormControl('');

	searchResults$ = new BehaviorSubject<ProductSearch[]>([]);
	searchHistoryResults$ = new BehaviorSubject<ProductHitHistory[]>([]);

	showSearch = false; // Флаг отображения выпадающего списка
	showHistory = false; // Флаг отображения выпадающего списка

	@ViewChild('searchContainer') searchContainer!: ElementRef;

	@Input() searchValues$!: Observable<ProductSearch[]>;
	@Output() searchProduct = new EventEmitter<unknown>();

	@Input() searchHistoryValues$!: Observable<ProductHitHistory[]>;
	@Output() searchHistoryProduct = new EventEmitter<unknown>();

	@Input() isAuthenticated: boolean = false;

	// Новое событие для передачи данных productOffer
	@Output() productOfferSelected = new EventEmitter<{
		productId: number;
		hitId: number;
		basketId?: number;
	}>();

	constructor(
		private cdr: ChangeDetectorRef,
		private router: Router,
	) {}

	public hasValue = false;

	ngOnInit() {
		this.searchControl.valueChanges.pipe(distinctUntilChanged()).subscribe(value => {
			this.hasValue = !!value;
		});
	}

	ngOnChanges(changes: SimpleChanges): void {
		// no-op

		if (changes['searchHistoryValues$']?.currentValue) {
			changes['searchHistoryValues$']?.currentValue.subscribe((value: any) => {
				this.searchHistoryResults$.next(value || []);
			});
		}

		if (changes['searchValues$'] && changes['searchValues$'].currentValue) {
			changes['searchValues$']?.currentValue.subscribe((value: any) => {
				const arr = Array.isArray(value) ? value : [];
				this.searchResults$.next(arr);

				// Автоматический переход при однозначном совпадении
				if (arr.length === 1) {
					this.navigateToProduct(arr[0]);
				}
			});
		}
	}

	/**
	 * Создает URL для страницы товара
	 * Для авторизованных: /offers/brand/article
	 * Для неавторизованных: /product/brand/article
	 */
	createOffersUrl(product: ProductSearch | ProductHitHistory): string {
		// brand может быть строкой (код бренда) или объектом с полем code
		const brand =
			typeof product.brand === 'string'
				? product.brand.toUpperCase()
				: (product.brand as any)?.code?.toUpperCase() || '';
		const oem = product.oem || '';

		// Для авторизованных: /offers/brand/article
		// Для неавторизованных: /product/brand/article
		const basePath = this.isAuthenticated ? '/offers' : '/product';

		return `${basePath}/${brand}/${oem}`;
	}

	/**
	 * Переходит на страницу товара
	 */
	navigateToProduct(product: ProductSearch | ProductHitHistory): void {
		// Для авторизованных пользователей отправляем событие productOfferSelected
		// Для неавторизованных просто переходим на страницу товара
		if (this.isAuthenticated) {
			// Подготавливаем данные для передачи
			const productId = Number(product.id) || 0;
			const hitId =
				'hitId' in product && product.hitId
					? Number(product.hitId)
					: 'productId' in product
						? Number(product.productId)
						: 0;
			const basketId = undefined; // basketId не доступен в этих типах

			// Создаем объект с данными для localStorage
			const productOfferData = {
				productId,
				hitId,
				basketId,
			};

			// Отправляем событие с данными только если hitId валиден
			if (hitId > 0) {
				this.productOfferSelected.emit(productOfferData);
			}
		}

		const url = this.createOffersUrl(product);
		this.router.navigate([url]);
		this.hideOpenDropdown('search');
		this.hideOpenDropdown('history');
		this.searchControl.setValue('');
	}

	/**
	 * Обработчик клика по элементу в выпадающем списке
	 */
	onProductClick(product: ProductSearch | ProductHitHistory): void {
		this.navigateToProduct(product);
	}

	clearSearch() {
		this.searchControl.setValue('');
	}

	/**
	 * Выполняет поиск по введенному значению
	 */
	private lastQuery = '';

	performSearch() {
		this.hideOpenDropdown('history');
		const v = String(this.searchControl.value || '').trim();

		// if (!v || v === this.lastQuery) return;
		this.lastQuery = v;

		// 1) Запрос к серверу (через шину вверх)
		this.searchProduct.emit(v);

		// 2) Не открываем окно сразу. Откроем только после получения ненулевых данных
		this.showSearch = false;
		this.cdr.markForCheck();

		// 3) Обновить контент окна, когда придут данные (однократно на этот запрос)
		this.searchValues$.pipe(take(1)).subscribe((data: ProductSearch[] | null | undefined) => {
			const arr = Array.isArray(data) ? data : [];
			this.searchResults$.next(arr);

			// Открываем окно только если есть данные
			this.hideOpenDropdown('search', arr.length > 0);
			this.cdr.markForCheck();
		});

		this.hideOpenDropdown('search', true);
	}

	/**
	 * Открывает или закрывает историю поиска
	 */
	openHistory() {
		this.searchHistoryProduct.emit();
		this.hideOpenDropdown('search');

		if (this.searchHistoryResults$) {
			this.searchHistoryResults$.pipe().subscribe(data => {
				this.showHistory = data.length > 0;
				this.cdr.detectChanges();
			});
		}
	}

	/**
	 * Восстанавливает окно поиска при клике в input:
	 * - скрывает историю
	 * - если есть значение и кэшированные результаты — показывает список
	 * - если кэша нет, запускает поиск
	 */
	recoveryPerformSearch(): void {
		const searchValue = String(this.searchControl.value || '').trim();
		if (!searchValue) return;
		this.hideOpenDropdown('history');
		const cached = this.searchResults$.value;
		this.hideOpenDropdown('search', cached.length > 0); // открываем только если есть кэш
		this.cdr.markForCheck();
	}

	/**
	 * Закрывает или открывает все выпадающие списки
	 */
	hideOpenDropdown(name: string, value: boolean = false) {
		switch (name) {
			case 'history': {
				this.showHistory = value;
				break;
			}
			case 'search': {
				this.showSearch = value;
				break;
			}
		}
	}

	/**
	 * Закрываем выпадающее меню при клике вне компонента
	 */
	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		const target = event.target as Node | null;
		if (!target) return;
		if (!this.searchContainer?.nativeElement.contains(target)) {
			this.hideOpenDropdown('search');
			this.hideOpenDropdown('history');
		}
	}
}
