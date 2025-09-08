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
    console.log("changes", changes);

		if (changes['searchHistoryValues$']?.currentValue) {
			changes['searchHistoryValues$']?.currentValue.subscribe((value: any) => {
				this.searchHistoryResults$.next(value || []);
			});
		}

		if (changes['searchValues$'] && changes['searchValues$'].currentValue) {
			changes['searchValues$']?.currentValue.subscribe((value: any) => {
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
		const brand = product.brand?.toUpperCase() || '';
		const oem = product.oem || '';

		console.log('product при переходе на offers', product);

		return `/offers/${brand}/${oem}`;
	}

	/**
	 * Переходит на страницу товара
	 */

	// поправить логику убрать тестовые данные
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
		this.hideDropdown('search');
		this.hideDropdown('history');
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
	performSearch() {
		this.hideDropdown('history');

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
		this.hideDropdown('search');

		if (this.searchHistoryResults$) {
			this.searchHistoryResults$.pipe().subscribe(data => {
				this.showHistory = data.length > 0;
				this.cdr.detectChanges();
			});
		}
	}

	/**
	 * Закрывает все выпадающие списки
	 */
	hideDropdown(name: string) {
		switch (name) {
			case 'history': {
				this.showHistory = false;
				break;
			}
			case 'search': {
				this.showSearch = false;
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
			this.hideDropdown('search');
			this.hideDropdown('history');
		}
	}
}
