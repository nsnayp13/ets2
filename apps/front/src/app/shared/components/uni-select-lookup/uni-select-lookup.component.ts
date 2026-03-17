import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	EventEmitter,
	forwardRef,
	inject,
	Input,
	OnDestroy,
	OnInit,
	Output,
	signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { UniSelectLookupFacade } from './uni-select-lookup.facade';
import { UniSelectLookupStore } from './uni-select-lookup.store';
import { LookupConfig, LookupOption, GetItemQuery, GetItemsQuery } from './uni-select-lookup.types';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { environment } from '../../../../environments/environment';

/**
 * Универсальный lookup компонент для выбора сущностей
 *
 * @description
 * Компонент для выбора сущностей с поиском. Поддерживает:
 * - Кэширование в глобальном сторе
 * - Настраиваемые фильтры через inputs
 * - Уникальные значения
 * - Слабую связанность через фасад
 *
 * @example
 * ```html
 * <ets-uni-select-lookup
 *   entityType="user"
 *   [config]="userLookupConfig"
 *   [getItemQuery]="getUserQuery"
 *   [getItemsQuery]="getUsersQuery"
 *   [(ngModel)]="selectedUserId"
 * ></ets-uni-select-lookup>
 * ```
 */
@Component({
	selector: 'ets-uni-select-lookup',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		SelectModule,
		ButtonModule,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
	],
	templateUrl: './uni-select-lookup.component.html',
	styleUrl: './uni-select-lookup.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
	providers: [
		{
			provide: NG_VALUE_ACCESSOR,
			useExisting: forwardRef(() => UniSelectLookupComponent),
			multi: true,
		},
	],
})
export class UniSelectLookupComponent<TItem = unknown, TFilter = Record<string, unknown>>
	implements ControlValueAccessor, OnInit, OnDestroy
{
	private readonly facade = inject(UniSelectLookupFacade);
	private readonly store = inject(UniSelectLookupStore);
	private readonly cdr = inject(ChangeDetectorRef);
	private readonly destroy$ = new Subject<void>();

	/** Тип сущности для кэширования (например, 'user', 'client', 'brand') */
	@Input({ required: true }) entityType!: string;

	/** Конфигурация lookup */
	@Input({ required: true }) config!: LookupConfig<TItem, TFilter>;

	/** GraphQL запрос для получения одного элемента */
	@Input({ required: true }) getItemQuery!: GetItemQuery<TItem>;

	/** GraphQL запрос для получения списка элементов */
	@Input({ required: true }) getItemsQuery!: GetItemsQuery<TItem, TFilter>;

	/** Режим редактирования (опциональный, для использования с lib-control-wrap) */
	@Input() editMode = false;

	/** Ошибки валидации (опциональный, для использования с lib-control-wrap) */
	@Input() errors: string[] | { message: string } | { message: string }[] | null = null;

	/** Метка поля (опциональный, для использования с lib-control-wrap) */
	@Input() label?: string;

	/** Обязательное поле (звёздочка у label) */
	@Input() required = false;

	/** Максимальная длина отображаемого текста (если не указано, строка не обрезается) */
	@Input() maxLabelLength: number | string | undefined;

	private _maxLabelLength: number | null = null;

	/** Размер селекта (приоритет над config.size) */
	@Input() size?: 'small' | 'large';

	/** Дополнительные CSS классы для input элемента PrimeNG Select */
	@Input() inputStyleClass?: string;

	/** Показывать ли фото (по умолчанию true) */
	@Input() showPhoto = true;

	/** CSS класс для шрифта текста (например, 'text-sm', 'text-lg') */
	@Input() textFontClass?: string;

	/** Ширина для p-select (по умолчанию '100%') */
	@Input() width = '100%';

	/** Событие изменения режима редактирования */
	@Output() editModeChange = new EventEmitter<boolean>();

	/** Событие отмены изменений */
	@Output() canceled = new EventEmitter<void>();

	/** Текущее значение (ID) */
	_value: number | null = null;

	/** Исходное значение для отмены */
	private originalValue: number | null = null;

	/** Опции для селекта */
	options = signal<LookupOption[]>([]);

	/** Идёт загрузка элемента по ID */
	loadingById = signal(false);

	/** Идёт поиск */
	searching = signal(false);

	/** Размер селекта (приоритет: @Input() size > config.size, если не указан - undefined) */
	get selectSize(): 'small' | 'large' | undefined {
		// Приоритет: input параметр > config.size
		// Если ни один не указан, возвращаем undefined (дефолтный размер PrimeNG)
		if (this.size !== undefined && this.size !== null) {
			return this.size;
		}
		if (this.config.size !== undefined && this.config.size !== null) {
			return this.config.size;
		}
		return undefined;
	}

	/**
	 * Формирует URL для фото из filepath
	 * @param filepath - путь к файлу (может содержать обратные слеши для Windows)
	 * @returns полный URL для доступа к изображению
	 */
	private buildPhotoUrl(filepath: string | null | undefined): string | null {
		if (!filepath) {
			return null;
		}

		// Нормализуем путь: заменяем обратные слеши на прямые и убираем лишние пробелы
		const normalizedPath = filepath
			.trim()
			.replace(/\\/g, '/') // Заменяем обратные слеши на прямые
			.replace(/\/+/g, '/') // Убираем двойные слеши
			.replace(/^\/+/, ''); // Убираем ведущие слеши

		if (!normalizedPath) {
			return null;
		}

		// Для локальной разработки используем бэкенд (http://localhost:3000)
		// Для продакшена используем apiUrlImages или apiUrl
		let baseUrl: string;
		if (!environment.production) {
			// Локальная разработка: используем бэкенд сервер (файлы раздаются через /uploads)
			// Извлекаем базовый URL из apiUrl, убирая /api
			const backendUrl = environment.apiUrl.replace(/\/api\/?$/, '');
			baseUrl = backendUrl || 'http://localhost:3000';
		} else {
			// Продакшен: используем apiUrlImages для изображений, иначе apiUrl (убираем /api)
			const prodApiUrl =
				environment.apiUrlImages || environment.apiUrl.replace(/\/api\/?$/, '');
			baseUrl = prodApiUrl || 'https://api.etsgroup.ru';
		}

		// Убираем завершающий слеш из baseUrl, если есть
		const cleanBaseUrl = baseUrl.replace(/\/$/, '');

		// Формируем полный URL
		return `${cleanBaseUrl}/${normalizedPath}`;
	}

	private filterSubject = new Subject<string>();
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	private onChange: (value: number | null) => void = () => {};
	// eslint-disable-next-line @typescript-eslint/no-empty-function
	private onTouched: () => void = () => {};

	/** Состояние disabled (можно передать напрямую или через formControl) */
	@Input() disabled: boolean | undefined = undefined;

	/** Внутреннее состояние disabled из FormControl (через setDisabledState) */
	private _disabledFromControl = false;

	/** Внутреннее состояние disabled из проверки прав */
	private _disabledFromPermissionCheck = false;

	/** Вычисляемое состояние disabled (объединяет Input, FormControl и проверку прав) */
	get isDisabled(): boolean {
		// Если Input disabled установлен явно, используем его
		if (this.disabled !== undefined) {
			return this.disabled;
		}
		// Объединяем состояние из FormControl и проверки прав
		return this._disabledFromControl || this._disabledFromPermissionCheck;
	}

	ngOnInit(): void {
		// Инициализируем maxLabelLength один раз при старте
		// Преобразуем в число, если строка
		const numValue =
			typeof this.maxLabelLength === 'string'
				? Number(this.maxLabelLength)
				: this.maxLabelLength;
		// Если значение не передано или невалидно, устанавливаем null (без ограничения)
		this._maxLabelLength =
			numValue != null && !isNaN(numValue) && numValue > 0 ? numValue : null;

		// Настройка дебаунса для поиска
		const debounce = this.config.debounceTime ?? 300;
		this.filterSubject
			.pipe(debounceTime(debounce), distinctUntilChanged(), takeUntil(this.destroy$))
			.subscribe(text => this.searchItems(text));
	}

	ngOnDestroy(): void {
		this.destroy$.next();
		this.destroy$.complete();
	}

	/**
	 * Загрузка элемента по ID
	 */
	private loadItemById(id: number): void {
		// Проверяем кэш
		const cached = this.store.getCachedOption(this.entityType, id);
		if (cached) {
			// Если опция в кэше, добавляем её к существующим опциям (если её там нет)
			const currentOptions = this.options();
			const exists = currentOptions.some(opt => opt.value === id);
			if (!exists) {
				this.options.set([...currentOptions, cached]);
			} else {
				// Обновляем существующую опцию
				this.options.set(currentOptions.map(opt => (opt.value === id ? cached : opt)));
			}
			return;
		}

		this.loadingById.set(true);
		// Создаём запрос с актуальным ID
		const query: GetItemQuery<TItem> = {
			query: this.getItemQuery.query,
			variables: { ...this.getItemQuery.variables, id },
		};
		this.facade
			.getById(query)
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: item => {
					if (item) {
						const label = this.config.labelFn(item);
						// Формируем URL для фото
						const photoFile = (item as TItem & { photoFile?: { filepath?: string } })
							.photoFile;
						const photoUrl = this.buildPhotoUrl(photoFile?.filepath);

						const option: LookupOption = {
							label,
							value: id,
							photo: photoUrl,
							active: (item as TItem & { active?: boolean | null }).active ?? null,
						};
						// Добавляем опцию к существующим (или обновляем, если уже есть)
						const currentOptions = this.options();
						const exists = currentOptions.some(opt => opt.value === id);
						if (!exists) {
							this.options.set([...currentOptions, option]);
						} else {
							this.options.set(
								currentOptions.map(opt => (opt.value === id ? option : opt)),
							);
						}
						// Сохраняем в кэш
						this.store.setCachedOption(this.entityType, id, option);
					} else {
						// Если данные не пришли, создаем минимальную опцию
						const fallbackOption: LookupOption = { label: String(id), value: id };
						const currentOptions = this.options();
						const exists = currentOptions.some(opt => opt.value === id);
						if (!exists) {
							this.options.set([...currentOptions, fallbackOption]);
						}
					}
					this.loadingById.set(false);
				},
				error: () => {
					this.options.set([{ label: String(id), value: id }]);
					this.loadingById.set(false);
				},
			});
	}

	/**
	 * Поиск элементов
	 */
	private searchItems(searchText: string): void {
		const trimmed = (searchText ?? '').trim();
		const minLength = this.config.minSearchLength ?? 2;

		if (trimmed.length < minLength) {
			// Показываем только выбранный элемент, если есть
			if (this._value != null) {
				this.loadItemById(this._value);
			} else {
				this.options.set([]);
			}
			this.searching.set(false);
			return;
		}

		// Проверяем кэш поиска
		const searchKey = this.getSearchKey(trimmed);
		const cached = this.store.getCachedSearch(this.entityType, searchKey);
		if (cached) {
			this.options.set(this.ensureUnique(cached));
			this.searching.set(false);
			return;
		}

		this.searching.set(true);

		// Создаём фильтр
		const baseFilter = this.config.baseFilter ?? {};
		const searchFilter = this.config.createFilterFromSearch
			? this.config.createFilterFromSearch(trimmed)
			: {};
		const filter = { ...baseFilter, ...searchFilter } as TFilter;

		// Обновляем запрос с фильтром
		const query: GetItemsQuery<TItem, TFilter> = {
			...this.getItemsQuery,
			variables: { ...this.getItemsQuery.variables, filter },
		};

		this.facade
			.search<TItem, TFilter>(query)
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: items => {
					const options: LookupOption[] = items.map(item => {
						// Формируем URL для фото
						const photoFile = (item as TItem & { photoFile?: { filepath?: string } })
							.photoFile;
						const photoUrl = this.buildPhotoUrl(photoFile?.filepath);

						return {
							label: this.config.labelFn(item),
							value: this.config.idFn(item),
							photo: photoUrl,
							active: (item as TItem & { active?: boolean | null }).active ?? null,
						};
					});
					// Убеждаемся, что значения уникальны
					const uniqueOptions = this.ensureUnique(options);
					this.options.set(uniqueOptions);
					// Сохраняем в кэш
					this.store.setCachedSearch(this.entityType, searchKey, uniqueOptions);
					this.searching.set(false);
				},
				error: () => {
					this.options.set([]);
					this.searching.set(false);
				},
			});
	}

	/**
	 * Обеспечивает уникальность значений в опциях
	 */
	private ensureUnique(options: LookupOption[]): LookupOption[] {
		const seen = new Set<number>();
		return options.filter(opt => {
			if (seen.has(opt.value)) {
				return false;
			}
			seen.add(opt.value);
			return true;
		});
	}

	/**
	 * Генерирует ключ для кэша поиска
	 */
	private getSearchKey(searchText: string): string {
		const baseFilterKey = this.config.baseFilter ? JSON.stringify(this.config.baseFilter) : '';
		return `${baseFilterKey}_${searchText}`;
	}

	/**
	 * Обработчик фильтрации в селекте
	 */
	onFilter(event: { filter: string | null }): void {
		this.filterSubject.next((event.filter ?? '').trim());
	}

	/**
	 * Обработчик открытия селекта
	 */
	onShow(): void {
		// Загружаем выбранный элемент, если есть
		if (this._value != null) {
			this.loadItemById(this._value);
		}

		// Загружаем начальный список с базовым фильтром
		this.loadInitialList();
	}

	/**
	 * Загрузка начального списка при открытии селекта
	 */
	private loadInitialList(): void {
		// Используем пустой поисковый ключ для начального списка
		const searchKey = this.getSearchKey('');
		const cached = this.store.getCachedSearch(this.entityType, searchKey);
		if (cached) {
			this.options.set(this.ensureUnique(cached));
			return;
		}

		this.searching.set(true);

		// Создаём фильтр только с базовым фильтром (без поискового текста)
		const baseFilter = this.config.baseFilter ?? {};
		const filter = baseFilter as TFilter;

		// Обновляем запрос с фильтром
		const query: GetItemsQuery<TItem, TFilter> = {
			...this.getItemsQuery,
			variables: { ...this.getItemsQuery.variables, filter },
		};

		this.facade
			.search<TItem, TFilter>(query)
			.pipe(takeUntil(this.destroy$))
			.subscribe({
				next: items => {
					const options: LookupOption[] = items.map(item => {
						// Формируем URL для фото
						const photoFile = (item as TItem & { photoFile?: { filepath?: string } })
							.photoFile;
						const photoUrl = this.buildPhotoUrl(photoFile?.filepath);

						return {
							label: this.config.labelFn(item),
							value: this.config.idFn(item),
							photo: photoUrl,
							active: (item as TItem & { active?: boolean | null }).active ?? null,
						};
					});
					// Убеждаемся, что значения уникальны
					const uniqueOptions = this.ensureUnique(options);

					// Объединяем с существующими опциями (например, с выбранным элементом)
					const currentOptions = this.options();
					const mergedOptions = this.ensureUnique([...currentOptions, ...uniqueOptions]);
					this.options.set(mergedOptions);

					// Сохраняем в кэш
					this.store.setCachedSearch(this.entityType, searchKey, uniqueOptions);
					this.searching.set(false);
				},
				error: () => {
					this.searching.set(false);
				},
			});
	}

	/**
	 * Обработчик изменения значения
	 */
	onChangeValue(value: number | null): void {
		this._value = value;
		// Вызываем onChange для уведомления формы об изменении
		this.onChange(value);
		// Обновляем UI для OnPush
		this.cdr.markForCheck();
		if (value != null) {
			// Проверяем, есть ли уже опция в списке
			const existingOption = this.options().find(opt => opt.value === value);
			if (!existingOption) {
				// Если опции нет, загружаем её
				this.loadItemById(value);
			}
		} else {
			this.options.set([]);
		}
	}

	/**
	 * Обработчик blur
	 */
	onBlur(): void {
		this.onTouched();
	}

	/**
	 * Получить выбранную опцию по текущему значению
	 */
	getSelectedOption(): LookupOption | undefined {
		if (this._value == null) {
			return undefined;
		}
		return this.options().find(opt => opt.value === this._value);
	}

	/**
	 * Получить отображаемое значение для режима чтения
	 */
	getDisplayValue(): string {
		if (this._value == null) {
			return '';
		}
		const option = this.getSelectedOption();
		return option?.label ?? `ID: ${this._value}`;
	}

	/**
	 * Обработчик изменения режима редактирования
	 */
	onEditModeChange(isEdit: boolean): void {
		if (isEdit) {
			// Сохраняем исходное значение при входе в режим редактирования
			this.originalValue = this._value;
			// Проверяем права на редактирование при входе в режим редактирования
			this.checkEditPermissions(this._value);
		}
		this.editMode = isEdit;
		this.editModeChange.emit(isEdit);
	}

	/**
	 * Обработчик отмены изменений
	 */
	onCancel(): void {
		if (this.originalValue !== undefined) {
			this._value = this.originalValue;
			this.onChange(this.originalValue);
			if (this.originalValue != null) {
				this.loadItemById(this.originalValue);
			} else {
				this.options.set([]);
			}
		}
		this.editMode = false;
		this.originalValue = null;
		this.editModeChange.emit(false);
		this.canceled.emit();
	}

	/**
	 * Получить инициалы из имени для аватара-заглушки
	 */
	getInitials(label: string): string {
		if (!label) return '?';
		const parts = label.split(' ').filter(Boolean);
		if (parts.length === 0) return '?';
		if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
		return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
	}

	/**
	 * Обрезать текст до указанной длины с многоточием
	 * Если maxLabelLength не установлен (null), возвращает полную строку
	 */
	truncateLabel(label: string): string {
		if (!label) return '';
		// Если maxLength не установлен (null), возвращаем полную строку
		if (this._maxLabelLength == null) return label;
		if (label.length <= this._maxLabelLength) return label;
		return label.substring(0, this._maxLabelLength) + '...';
	}

	// --- ControlValueAccessor ---

	writeValue(value: number | null): void {
		this._value = value;
		if (value != null) {
			// Сначала проверяем кэш
			const cached = this.store.getCachedOption(this.entityType, value);
			if (cached) {
				// Если опция в кэше, устанавливаем её сразу
				const currentOptions = this.options();
				const exists = currentOptions.some(opt => opt.value === value);
				if (!exists) {
					this.options.set([...currentOptions, cached]);
				}
			} else {
				// Если нет в кэше, загружаем
				this.loadItemById(value);
			}
			// Проверяем права на редактирование при установке значения
			this.checkEditPermissions(value);
		} else {
			this.options.set([]);
			// Если значение null, разрешаем редактирование (если нет других ограничений)
			this._disabledFromPermissionCheck = false;
		}
	}

	registerOnChange(fn: (value: number | null) => void): void {
		this.onChange = fn;
	}

	registerOnTouched(fn: () => void): void {
		this.onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this._disabledFromControl = isDisabled;
	}

	/**
	 * Проверка прав на редактирование
	 */
	private async checkEditPermissions(currentValue: number | null): Promise<void> {
		const canEditFn = this.config.canEditFn;
		if (!canEditFn) {
			// Если функция проверки прав не задана, разрешаем редактирование
			this._disabledFromPermissionCheck = false;
			this.cdr.markForCheck();
			return;
		}

		try {
			const canEdit = await Promise.resolve(canEditFn(currentValue));
			// Если canEdit = true, то разрешаем редактирование (disabled = false)
			// Если canEdit = false, то блокируем редактирование (disabled = true)
			this._disabledFromPermissionCheck = !canEdit;
		} catch {
			// В случае ошибки блокируем редактирование
			this._disabledFromPermissionCheck = true;
		}
		this.cdr.markForCheck();
	}
}
