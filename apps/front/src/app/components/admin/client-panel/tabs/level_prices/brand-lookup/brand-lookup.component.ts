import {
	ChangeDetectionStrategy,
	Component,
	effect,
	forwardRef,
	inject,
	OnDestroy,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { BrandsCacheService } from '../../../../../../core/services/brands-cache.service';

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
	private brandsCacheService = inject(BrandsCacheService);
	private destroy$ = new Subject<void>();

	// Значение контрола (публичное для шаблона)
	_value: number | null = null;

	// Опции для селекта
	brandOptions = signal<Array<{ label: string; value: number }>>([]);

	// Текст фильтра
	private filterText = signal<string>('');
	private filterSubject = new Subject<string>();

	// Все бренды из кеша
	allBrands = this.brandsCacheService.getBrandsSignal();

	// Callbacks для ControlValueAccessor (инициализируем no-op реализациями)
	private onChange: (value: number | null) => void = value => {
		// помечаем параметр как использованный, чтобы не ругался линтер
		void value;
	};

	private onTouched: () => void = () => {
		// no-op по умолчанию, переопределяется Angular формами
		return;
	};

	// Состояние disabled
	disabled = false;

	constructor() {
		// Настраиваем debounce для фильтрации (уменьшен до 150мс для более быстрой реакции)
		this.filterSubject
			.pipe(debounceTime(150), distinctUntilChanged(), takeUntil(this.destroy$))
			.subscribe(filterText => {
				this.filterText.set(filterText);
				this.updateOptions(filterText);
			});

		// Инициализируем пустые опции (показываем только при фильтрации)
		this.brandOptions.set([]);

		// Реакция на изменения списка брендов:
		// когда кеш брендов загрузится после установки значения контрола,
		// мы пересчитаем опции, чтобы выбранный бренд появился в выпадающем списке.
		effect(() => {
			// Читаем allBrands(), чтобы effect подписался на изменения
			void this.allBrands();
			// Пересчитываем опции с текущим фильтром и значением
			this.updateOptions(this.filterText());
		});
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	/**
	 * Обновляет опции на основе фильтра
	 */
	private updateOptions(filterText: string): void {
		const allBrands = this.allBrands();
		const currentValue = this._value;

		// Если есть выбранное значение, добавляем его в опции
		const options: Array<{ label: string; value: number }> = [];

		if (currentValue !== null && currentValue !== undefined) {
			const selectedBrand = allBrands.find(b => b.id === currentValue);
			if (selectedBrand) {
				options.push({
					label: selectedBrand.code || selectedBrand.name || String(selectedBrand.id),
					value: selectedBrand.id,
				});
			}
		}

		// Если фильтр пустой или меньше 2 символов, показываем только выбранный бренд (если есть)
		if (!filterText || filterText.length < 2) {
			this.brandOptions.set(options);
			return;
		}

		// Фильтруем бренды напрямую (минимум 2 символа для предотвращения зависаний)
		const lowerSearch = filterText.toLowerCase();
		const filteredBrands = allBrands.filter(brand => {
			const name = (brand.name || '').toLowerCase();
			const code = (brand.code || '').toLowerCase();
			return name.includes(lowerSearch) || code.includes(lowerSearch);
		});

		const filteredOptions = filteredBrands.map(brand => ({
			label: brand.code || brand.name || String(brand.id),
			value: brand.id,
		}));

		// Объединяем выбранный бренд с отфильтрованными (убираем дубликаты)
		const existingValues = new Set(options.map(opt => opt.value));
		const newOptions = [
			...options,
			...filteredOptions.filter(opt => !existingValues.has(opt.value)),
		];

		this.brandOptions.set(newOptions);
	}

	/**
	 * Обработчик фильтрации
	 */
	onFilter(event: { filter: string | null }): void {
		const filterText = (event.filter || '').trim();
		// Обновляем опции сразу (без debounce для более быстрой реакции)
		// но используем debounce для оптимизации
		this.filterSubject.next(filterText);
	}

	/**
	 * Обработчик открытия селекта
	 */
	onShow(): void {
		// При открытии обновляем опции, чтобы выбранный бренд был виден
		// Если фильтр пустой, показываем только выбранный бренд (если есть)
		const currentFilter = this.filterText();
		this.updateOptions(currentFilter);
	}

	/**
	 * Обработчик изменения значения
	 */
	onChangeValue(value: number | null): void {
		this._value = value;
		this.onChange(value);
		this.updateOptions(this.filterText());
	}

	/**
	 * Обработчик blur
	 */
	onBlur(): void {
		this.onTouched();
	}

	// ControlValueAccessor implementation
	writeValue(value: number | null): void {
		this._value = value;
		// Обновляем опции, чтобы выбранный бренд был виден
		this.updateOptions(this.filterText());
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
