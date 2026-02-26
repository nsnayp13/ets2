import {
	ChangeDetectionStrategy,
	Component,
	forwardRef,
	inject,
	Input,
	OnChanges,
	OnDestroy,
	signal,
	SimpleChanges,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import {
	PRODUCT_LOOKUP_QUERY,
	ProductLookupFilter,
	ProductOutput,
	ProductsLookupResponse,
	ProductsLookupVariables,
} from './product-lookup.graphql';

export interface ProductOption {
	label: string;
	value: number;
}

/**
 * Реактивный контрол выбора продукта из каталога.
 * - value: только id (number | null) — на вход и на выход.
 * - Сам запрашивает продукт по id для отображения метки.
 * - Поиск: при вводе от minSearchLength символов — запрос на бэк по oemSearch.
 * - baseFilter: дополнительные фильтры (typeIds, brandIds и т.д.) применяются к каждому запросу.
 */
@Component({
	selector: 'ets-product-lookup',
	standalone: true,
	imports: [CommonModule, FormsModule, SelectModule],
	templateUrl: './product-lookup.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => ProductLookupComponent),
			multi: true,
		},
	],
})
export class ProductLookupComponent implements ControlValueAccessor, OnChanges, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly destroy$ = new Subject<void>();

	/** Базовый фильтр, применяемый ко всем запросам (например, { typeIds: [19, 20] }) */
	@Input() baseFilter: ProductLookupFilter = {};

	/** Минимальное количество символов для запуска поиска */
	@Input() minSearchLength = 3;

	/** Placeholder для поля выбора */
	@Input() placeholder = 'Выберите продукт';

	_value: number | null = null;

	productOptions = signal<ProductOption[]>([]);
	loadingById = signal(false);
	searching = signal(false);

	private filterSubject = new Subject<string>();

	private onChange: (value: number | null) => void = () => void 0;
	private onTouched: () => void = () => void 0;
	disabled = false;

	constructor() {
		this.filterSubject
			.pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
			.subscribe(text => this.searchProducts(text));
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (changes['baseFilter'] && !changes['baseFilter'].firstChange) {
			// При изменении baseFilter перезагружаем текущее значение
			if (this._value != null) {
				this.loadProductById(this._value);
			}
		}
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	private buildLabel(item: Pick<ProductOutput, 'oem' | 'name'>): string {
		return item.name ? `${item.oem} — ${item.name}` : item.oem;
	}

	private loadProductById(id: number): void {
		this.loadingById.set(true);
		this.apollo
			.query<ProductsLookupResponse, ProductsLookupVariables>({
				query: PRODUCT_LOOKUP_QUERY,
				variables: { filter: { ids: [id] } },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const product = res.data?.products?.[0];
					const label = product ? this.buildLabel(product) : String(id);
					this.productOptions.set([{ label, value: id }]);
					this.loadingById.set(false);
				},
				error: () => {
					this.productOptions.set([{ label: String(id), value: id }]);
					this.loadingById.set(false);
				},
			});
	}

	private searchProducts(searchText: string): void {
		const trimmed = (searchText ?? '').trim();

		if (trimmed.length < this.minSearchLength) {
			if (this._value != null) {
				this.loadProductById(this._value);
			} else {
				this.productOptions.set([]);
			}
			this.searching.set(false);
			return;
		}

		this.searching.set(true);
		this.apollo
			.query<ProductsLookupResponse, ProductsLookupVariables>({
				query: PRODUCT_LOOKUP_QUERY,
				variables: { filter: { ...this.baseFilter, oemSearch: trimmed } },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const products = res.data?.products ?? [];
					const options: ProductOption[] = products.map(p => ({
						label: this.buildLabel(p),
						value: p.id,
					}));
					this.productOptions.set(options);
					this.searching.set(false);
				},
				error: () => {
					this.productOptions.set([]);
					this.searching.set(false);
				},
			});
	}

	onFilter(event: { filter: string | null }): void {
		this.filterSubject.next((event.filter ?? '').trim());
	}

	onShow(): void {
		if (this._value != null) {
			this.loadProductById(this._value);
		} else {
			this.productOptions.set([]);
		}
	}

	onChangeValue(value: number | null): void {
		this._value = value;
		this.onChange(value);
		if (value != null) {
			this.loadProductById(value);
		} else {
			this.productOptions.set([]);
		}
	}

	onBlur(): void {
		this.onTouched();
	}

	writeValue(value: number | null): void {
		this._value = value;
		if (value != null) {
			this.loadProductById(value);
		} else {
			this.productOptions.set([]);
		}
	}

	registerOnChange(fn: (value: number | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.disabled = isDisabled;
	}
}
