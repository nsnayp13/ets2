import {
	ChangeDetectionStrategy,
	Component,
	forwardRef,
	inject,
	Input,
	OnDestroy,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { OverlayOptions } from 'primeng/api';
import { Apollo } from 'apollo-angular';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import {
	GET_BRAND,
	GET_BRANDS,
	GetBrandResponse,
	GetBrandVariables,
	GetBrandsResponse,
	GetBrandsVariables,
} from '../level_prices.graphql';

/** Опция для выпадающего списка: только id и отображаемый label (code). */
export interface BrandOption {
	label: string;
	value: number;
}

/**
 * Умный реактивный контрол выбора бренда.
 * - value: только id (number | null) — на вход и на выход.
 * - Сам запрашивает бренд по id для отображения code.
 * - Поиск: при вводе от 2 символов — запрос на бэк (поиск по code).
 * - Все запросы выполняются внутри компонента.
 */
@Component({
	selector: 'ets-brand-lookup',
	standalone: true,
	imports: [CommonModule, FormsModule, SelectModule],
	templateUrl: './brand-lookup.component.html',
	styleUrl: './brand-lookup.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => BrandLookupComponent),
			multi: true,
		},
	],
})
export class BrandLookupComponent implements ControlValueAccessor, OnDestroy {
	private readonly apollo = inject(Apollo);
	private readonly destroy$ = new Subject<void>();

	/** Текущее значение контрола — только id. */
	_value: number | null = null;

	/** Опции для селекта: выбранный бренд (по id) + результаты поиска. */
	brandOptions = signal<BrandOption[]>([]);

	/** Идёт загрузка бренда по id (для отображения). */
	loadingById = signal(false);

	/** Идёт поиск по строке. */
	searching = signal(false);

	private filterSubject = new Subject<string>();

	private onChange: (value: number | null) => void = () => {
		void 0;
	};
	private onTouched: () => void = () => {
		void 0;
	};
	disabled = false;

	/**
	 * Опционально: слияние с дефолтом `{ appendTo: 'body' }`.
	 * Нужно, например, для `baseZIndex` внутри модального окна (страница передаёт, shared — нет).
	 */
	@Input() overlayOptions?: OverlayOptions | null;

	get mergedOverlayOptions(): OverlayOptions {
		return { appendTo: 'body', ...this.overlayOptions };
	}

	constructor() {
		this.filterSubject
			.pipe(debounceTime(300), distinctUntilChanged(), takeUntil(this.destroy$))
			.subscribe(text => this.searchBrands(text));
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	/**
	 * Восстановление данных по id: запрос на бэк, подстановка code в опции.
	 */
	private loadBrandById(id: number): void {
		this.loadingById.set(true);
		this.apollo
			.query<GetBrandResponse, GetBrandVariables>({
				query: GET_BRAND,
				variables: { id },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const brand = res.data?.brand;
					const label = brand
						? (brand.code ?? brand.name ?? String(brand.id))
						: String(id);
					this.brandOptions.set([{ label, value: id }]);
					this.loadingById.set(false);
				},
				error: () => {
					this.brandOptions.set([{ label: String(id), value: id }]);
					this.loadingById.set(false);
				},
			});
	}

	/**
	 * Поиск брендов на бэке при вводе от 2 символов.
	 * Ищем и по code, и по name одновременно.
	 */
	private searchBrands(searchText: string): void {
		const trimmed = (searchText ?? '').trim();
		if (trimmed.length < 2) {
			// Показываем только выбранный бренд, если есть
			if (this._value != null) {
				this.loadBrandById(this._value);
			} else {
				this.brandOptions.set([]);
			}
			this.searching.set(false);
			return;
		}

		this.searching.set(true);
		// Ищем и по code, и по name - бэкенд поддерживает оба фильтра одновременно
		this.apollo
			.query<GetBrandsResponse, GetBrandsVariables>({
				query: GET_BRANDS,
				variables: { filter: { code: trimmed, name: trimmed } },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: res => {
					const brands = res.data?.brands ?? [];
					const options: BrandOption[] = brands.map(b => ({
						label: b.code ?? b.name ?? String(b.id),
						value: b.id,
					}));
					this.brandOptions.set(options);
					this.searching.set(false);
				},
				error: () => {
					this.brandOptions.set([]);
					this.searching.set(false);
				},
			});
	}

	onFilter(event: { filter: string | null }): void {
		this.filterSubject.next((event.filter ?? '').trim());
	}

	onShow(): void {
		// При открытии: если есть value — подгружаем отображение по id; иначе пустой список
		if (this._value != null) {
			this.loadBrandById(this._value);
		} else {
			this.brandOptions.set([]);
		}
	}

	onChangeValue(value: number | null): void {
		this._value = value;
		this.onChange(value);
		if (value != null) {
			this.loadBrandById(value);
		} else {
			this.brandOptions.set([]);
		}
	}

	onBlur(): void {
		this.onTouched();
	}

	// --- ControlValueAccessor: только id на вход и выход ---

	writeValue(value: number | null): void {
		this._value = value;
		if (value != null) {
			this.loadBrandById(value);
		} else {
			this.brandOptions.set([]);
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
