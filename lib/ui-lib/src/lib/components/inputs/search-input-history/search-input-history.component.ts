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
import { TagComponent } from '../../tag/tag.component';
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
		TagComponent,
		TruncateTextDirective,
		CircleStatusComponent,
	],
	templateUrl: './search-input-history.component.html',
	styleUrl: './search-input-history.component.scss',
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
		console.log('changes', changes);

		if (changes['searchHistoryValues$']?.currentValue) {
			changes['searchHistoryValues$']?.currentValue.subscribe((value: any) => {
				this.searchHistoryResults$.next(value || []);
			});
		}

		if (changes['searchValues$'] && changes['searchValues$'].currentValue) {
			console.log('searchValues$ changed, subscribing...');
			changes['searchValues$']?.currentValue.subscribe((value: any) => {
				console.log('searchValues$ emitted:', value);
				this.searchResults$.next(value || []);

				// Автоматический переход при однозначном совпадении
				if (value && value.length === 1) {
					this.navigateToProduct(value[0]);
				}
			});
		}
	}

	/**
	 * Создает URL для страницы offers
	 */
	createOffersUrl(product: ProductSearch | ProductHitHistory): string {
		console.log('createOffersUrl');
		const brand = product.brand?.toUpperCase() || '';
		const oem = product.oem || '';

		// console.log('product при переходе на offers', product);

		console.log('createOffersUrl');

		return `/offers/${brand}/${oem}`;
	}

	/**
	 * Переходит на страницу товара
	 */

	// поправить логику убрать тестовые данные
	// FIXME: что это она нужна ли и почему basketId undefined
	navigateToProduct(product: ProductSearch | ProductHitHistory): void {
		// Подготавливаем данные для передачи
		const productId = Number(product.id) || 0;
		const hitId = 'hitId' in product ? Number(product.hitId) : Number(product.productId);
		const basketId = undefined; // basketId не доступен в этих типах

		// Создаем объект с данными для localStorage
		const productOfferData = {
			productId,
			hitId,
			basketId,
		};

		// Отправляем событие с данными
		this.productOfferSelected.emit(productOfferData);
		console.log('🔍 Отправляем данные через событие:', productOfferData);

		const url = this.createOffersUrl(product);
		console.log('🔍 Переходим на URL:', url);
		this.router.navigate([url]);
		this.hideOpenDropdown('search');
		this.hideOpenDropdown('history');
		this.searchControl.setValue('');
	}

	/**
	 * Обработчик клика по элементу в выпадающем списке
	 */
	onProductClick(product: ProductSearch | ProductHitHistory): void {
		console.log('onProductClick');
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
		console.log('performSearch');
		this.hideOpenDropdown('history');
		const v = String(this.searchControl.value || '').trim();
		if (!v || v === this.lastQuery) return;
		this.lastQuery = v;

		// 1) Запрос к серверу (через шину вверх)
		this.searchProduct.emit(v);

		// 2) Не открываем окно сразу. Откроем только после получения ненулевых данных
		this.showSearch = false;
		console.log('showSearch set to false (wait for data):', this.showSearch);
		this.cdr.markForCheck();

		// 3) Обновить контент окна, когда придут данные (однократно на этот запрос)
		console.log('Subscribing to searchValues$...');
		this.searchValues$.pipe(take(1)).subscribe((data: ProductSearch[] | null | undefined) => {
			console.log('searchValues$ data received:', data);
			const arr = Array.isArray(data) ? data : [];
			this.searchResults$.next(arr);

			// Открываем окно только если есть данные
			this.showSearch = arr.length > 0;

			console.log('showSearch after data:', this.showSearch, 'data length:', arr.length);
			this.cdr.markForCheck();
		});
	}

	performSearch0() {
		this.hideOpenDropdown('history');

		console.log('performSearch');

		const searchValue = this.searchControl.value;

		if (searchValue) {
			this.searchProduct.emit(String(searchValue));
			this.searchProduct.emit();

			if (this.searchResults$) {
				this.searchResults$.subscribe(data => {
					this.showSearch = data.length > 0;
					this.cdr.markForCheck();
				});
			}
		}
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
		this.hideOpenDropdown('history', true);
		const cached = this.searchResults$.value;
		this.showSearch = cached.length > 0; // просто показываем кэш
		this.cdr.markForCheck();

		console.log('recoveryPerformSearch');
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
		if (!this.searchContainer?.nativeElement.contains(event.target)) {
			this.hideOpenDropdown('search');
			this.hideOpenDropdown('history');
		}
	}
}
