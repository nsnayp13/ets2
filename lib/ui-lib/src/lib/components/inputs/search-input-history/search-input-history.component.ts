import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	ElementRef,
	EventEmitter,
	HostListener,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	Output,
	SimpleChanges,
	ViewChild,
} from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { ProductHitHistory, ProductSearch } from '@common/back-gql/graphql';
import { BehaviorSubject, distinctUntilChanged, Observable } from 'rxjs';
import { take, throttleTime } from 'rxjs/operators';
import { fromEvent } from 'rxjs';
import { CircleStatusComponent } from '../../circle-status/circle-status.component';
import { Router } from '@angular/router';
import { TruncateTextDirective } from '../../../../../../shared/src/lib/directives/truncate-text.directive';
import { Popover } from 'primeng/popover';

@Component({
	selector: 'lib-search-input-history',
	standalone: true,
	imports: [
		CommonModule,
		ReactiveFormsModule,
		LucideAngularModule,
		TruncateTextDirective,
		CircleStatusComponent,
		Popover,
		DatePipe,
	],
	templateUrl: './search-input-history.component.html',
	styleUrl: './search-input-history.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchInputHistoryComponent implements OnChanges, OnInit, OnDestroy {
	searchControl = new FormControl('');

	searchResults$ = new BehaviorSubject<ProductSearch[]>([]);
	searchHistoryResults$ = new BehaviorSubject<ProductHitHistory[]>([]);

	showSearch = false; // Флаг отображения выпадающего списка
	showHistory = false; // Флаг отображения выпадающего списка

	selectedSearchIndex = -1; // Индекс выбранного элемента в результатах поиска
	selectedHistoryIndex = -1; // Индекс выбранного элемента в истории

	@ViewChild('searchContainer') searchContainer!: ElementRef;
	@ViewChild('searchPopover') searchPopover!: Popover; // Popover для результатов поиска
	@ViewChild('historyPopover') historyPopover!: Popover; // Popover для истории
	@ViewChild('searchList') searchList!: ElementRef<HTMLUListElement>;
	@ViewChild('historyList') historyList!: ElementRef<HTMLUListElement>;

	private scrollSubscription?: any;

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

	/**
	 * Получает ширину контейнера поиска для Popover
	 * На мобильных устройствах - полная ширина экрана, на десктопе - ширина контейнера
	 */
	get containerWidth(): string {
		// Проверяем, является ли устройство мобильным (ширина экрана меньше 768px)
		if (typeof window !== 'undefined' && window.innerWidth < 768) {
			return '100vw';
		}
		if (this.searchContainer?.nativeElement) {
			return `${this.searchContainer.nativeElement.offsetWidth}px`;
		}
		return '100%';
	}

	ngOnInit() {
		this.searchControl.valueChanges.pipe(distinctUntilChanged()).subscribe(value => {
			this.hasValue = !!value;
		});

		// Подписка на событие scroll с throttle для оптимизации
		if (typeof window !== 'undefined' && typeof document !== 'undefined') {
			this.scrollSubscription = fromEvent(window, 'scroll', { passive: true })
				.pipe(throttleTime(100))
				.subscribe(() => {
					this.hideOpenDropdown('search');
					this.hideOpenDropdown('history');
					this.selectedSearchIndex = -1;
					this.selectedHistoryIndex = -1;
				});
		}
	}

	ngOnDestroy() {
		if (this.scrollSubscription) {
			this.scrollSubscription.unsubscribe();
		}
	}

	/**
	 * Обработчик изменения размера окна для обновления ширины Popover
	 */
	@HostListener('window:resize', ['$event'])
	onResize() {
		// Принудительно обновляем отображение при изменении размера окна
		this.cdr.markForCheck();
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
		this.selectedSearchIndex = -1;
		this.selectedHistoryIndex = -1;
		this.searchControl.setValue('');
	}

	/**
	 * Обработчик клика по элементу в выпадающем списке
	 */
	onProductClick(product: ProductSearch | ProductHitHistory): void {
		this.navigateToProduct(product);
	}

	/**
	 * Обработчик нажатий клавиш для навигации
	 */
	onKeyDown(event: KeyboardEvent): void {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (this.showSearch) {
				this.navigateSearchResults(1);
			} else if (this.showHistory) {
				this.navigateHistoryResults(1);
			}
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (this.showSearch) {
				this.navigateSearchResults(-1);
			} else if (this.showHistory) {
				this.navigateHistoryResults(-1);
			}
		} else if (event.key === 'Enter') {
			event.preventDefault();
			if (this.showSearch && this.selectedSearchIndex >= 0) {
				this.selectSearchItem();
			} else if (this.showHistory && this.selectedHistoryIndex >= 0) {
				this.selectHistoryItem();
			} else {
				// Если ничего не выбрано, выполняем поиск
				this.performSearch(event);
			}
		} else if (event.key === 'Escape') {
			this.hideOpenDropdown('search');
			this.hideOpenDropdown('history');
			this.selectedSearchIndex = -1;
			this.selectedHistoryIndex = -1;
		}
	}

	/**
	 * Навигация по результатам поиска
	 */
	navigateSearchResults(direction: number): void {
		const results = this.searchResults$.value;
		if (results.length === 0) return;

		if (this.selectedSearchIndex === -1) {
			this.selectedSearchIndex = direction > 0 ? 0 : results.length - 1;
		} else {
			this.selectedSearchIndex += direction;
			if (this.selectedSearchIndex < 0) {
				this.selectedSearchIndex = results.length - 1;
			} else if (this.selectedSearchIndex >= results.length) {
				this.selectedSearchIndex = 0;
			}
		}

		this.scrollToSelected('search');
		this.cdr.markForCheck();
	}

	/**
	 * Навигация по истории поиска
	 */
	navigateHistoryResults(direction: number): void {
		const results = this.searchHistoryResults$.value;
		if (results.length === 0) return;

		if (this.selectedHistoryIndex === -1) {
			this.selectedHistoryIndex = direction > 0 ? 0 : results.length - 1;
		} else {
			this.selectedHistoryIndex += direction;
			if (this.selectedHistoryIndex < 0) {
				this.selectedHistoryIndex = results.length - 1;
			} else if (this.selectedHistoryIndex >= results.length) {
				this.selectedHistoryIndex = 0;
			}
		}

		this.scrollToSelected('history');
		this.cdr.markForCheck();
	}

	/**
	 * Выбор элемента из результатов поиска
	 */
	selectSearchItem(): void {
		const results = this.searchResults$.value;
		if (this.selectedSearchIndex >= 0 && this.selectedSearchIndex < results.length) {
			this.navigateToProduct(results[this.selectedSearchIndex]);
		}
	}

	/**
	 * Выбор элемента из истории поиска
	 */
	selectHistoryItem(): void {
		const results = this.searchHistoryResults$.value;
		if (this.selectedHistoryIndex >= 0 && this.selectedHistoryIndex < results.length) {
			this.navigateToProduct(results[this.selectedHistoryIndex]);
		}
	}

	/**
	 * Скроллит к выбранному элементу
	 */
	scrollToSelected(type: 'search' | 'history'): void {
		setTimeout(() => {
			const list = type === 'search' ? this.searchList : this.historyList;
			const selectedIndex = type === 'search' ? this.selectedSearchIndex : this.selectedHistoryIndex;

			if (!list?.nativeElement || selectedIndex < 0) return;

			const items = list.nativeElement.querySelectorAll('li');
			const selectedItem = items[selectedIndex] as HTMLElement;

			if (selectedItem) {
				selectedItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
			}
		}, 0);
	}

	clearSearch() {
		this.searchControl.setValue('');
	}

	/**
	 * Выполняет поиск по введенному значению
	 */
	private lastQuery = '';

	performSearch(event?: Event) {
		this.hideOpenDropdown('history');
		this.selectedHistoryIndex = -1;
		this.selectedSearchIndex = -1;
		const v = String(this.searchControl.value || '').trim();

		// if (!v || v === this.lastQuery) return;
		this.lastQuery = v;

		// 1) Запрос к серверу (через шину вверх)
		this.searchProduct.emit(v);

		// 2) Не открываем окно сразу. Откроем только после получения ненулевых данных
		this.showSearch = false;
		if (this.searchPopover) {
			this.searchPopover.hide();
		}
		this.cdr.markForCheck();

		// 3) Обновить контент окна, когда придут данные (однократно на этот запрос)
		this.searchValues$.pipe(take(1)).subscribe((data: ProductSearch[] | null | undefined) => {
			const arr = Array.isArray(data) ? data : [];
			this.searchResults$.next(arr);

			// Открываем окно только если есть данные
			if (arr.length > 0 && event) {
				this.hideOpenDropdown('search', true, event);
			}
			this.cdr.markForCheck();
		});

		if (event) {
			this.hideOpenDropdown('search', true, event);
		}
	}

	/**
	 * Открывает или закрывает историю поиска
	 */
	openHistory(event: Event) {
		this.searchHistoryProduct.emit();
		this.hideOpenDropdown('search');
		this.selectedSearchIndex = -1;
		this.selectedHistoryIndex = -1;

		if (this.searchHistoryResults$) {
			this.searchHistoryResults$.pipe(take(1)).subscribe(data => {
				this.showHistory = data.length > 0;
				if (data.length > 0) {
					this.hideOpenDropdown('history', true, event);
				}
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
	recoveryPerformSearch(event: Event): void {
		const searchValue = String(this.searchControl.value || '').trim();
		if (!searchValue) return;
		this.hideOpenDropdown('history');
		const cached = this.searchResults$.value;
		if (cached.length > 0) {
			this.hideOpenDropdown('search', true, event); // открываем только если есть кэш
		}
		this.cdr.markForCheck();
	}

	/**
	 * Закрывает или открывает все выпадающие списки
	 */
	hideOpenDropdown(name: string, value: boolean = false, event?: Event) {
		switch (name) {
			case 'history': {
				this.showHistory = value;
				if (value && this.historyPopover && event && this.searchContainer) {
					this.historyPopover.show(event, this.searchContainer.nativeElement);
					this.selectedHistoryIndex = -1;
				} else if (!value && this.historyPopover) {
					this.historyPopover.hide();
					this.selectedHistoryIndex = -1;
				}
				break;
			}
			case 'search': {
				this.showSearch = value;
				if (value && this.searchPopover && event && this.searchContainer) {
					this.searchPopover.show(event, this.searchContainer.nativeElement);
					this.selectedSearchIndex = -1;
				} else if (!value && this.searchPopover) {
					this.searchPopover.hide();
					this.selectedSearchIndex = -1;
				}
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
			this.selectedSearchIndex = -1;
			this.selectedHistoryIndex = -1;
		}
	}

	/**
	 * Закрывает Popover при скролле страницы
	 */
	@HostListener('document:scroll', ['$event'])
	onScroll(event: Event) {
		// Закрываем оба Popover при скролле
		this.hideOpenDropdown('search');
		this.hideOpenDropdown('history');
		this.selectedSearchIndex = -1;
		this.selectedHistoryIndex = -1;
	}

	/**
	 * Закрывает Popover при скролле (альтернативный обработчик для window)
	 */
	@HostListener('window:scroll', ['$event'])
	onWindowScroll(event: Event) {
		// Закрываем оба Popover при скролле
		this.hideOpenDropdown('search');
		this.hideOpenDropdown('history');
		this.selectedSearchIndex = -1;
		this.selectedHistoryIndex = -1;
	}
}
