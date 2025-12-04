import {
	ChangeDetectionStrategy,
	Component,
	DestroyRef,
	EventEmitter,
	Input,
	OnDestroy,
	OnInit,
	Output,
	inject,
	ApplicationRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Subject, Subscription } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { AsyncPipe } from '@angular/common';
import { gql } from 'apollo-angular';
import { Apollo } from 'apollo-angular';
import { DxDataGridExtendedComponent } from '../dx-datagrid-extended/dx-data-grid-extended.component';
import { Period } from '@ets/types/ts';
import { TableState } from '../dx-datagrid-extended/models/table-state.interface';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

/**
 * Компонент-обертка над ets-dx-data-grid-extended с поддержкой динамической загрузки GraphQL данных
 * на основе видимости столбцов.
 */
@Component({
	selector: 'ets-dx-data-grid-gql',
	templateUrl: './dx-data-grid-gql.component.html',
	styleUrls: ['./dx-data-grid-gql.component.css'],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [AsyncPipe, DxDataGridExtendedComponent],
})
export class DxDataGridGqlComponent implements OnInit, OnDestroy {
	private apollo = inject(Apollo);
	private app = inject(ApplicationRef);
	private destroyRef = inject(DestroyRef);

	// === INPUTS ===
	/** Столбцы таблицы */
	@Input() columns: Any[] = [];

	/** Название GraphQL запроса (например 'users', 'clients') */
	@Input() gqlQuery!: string;
	@Input() gqlName!: string;

	/** Прокидываем все Inputs из ets-dx-data-grid-extended */
	@Input() showCalendar = false;
	@Input() showStateManager = true;
	@Input() tableName?: string;
	@Input() keyExpr = 'id';
	@Input() loading = false;
	@Input() period?: Period;
	@Input() initialStateId?: number;

	// === OUTPUTS ===
	/** Данные таблицы */
	@Output() data$ = new EventEmitter<Any[]>();

	/** Состояние загрузки */
	@Output() loading$ = new EventEmitter<boolean>();

	/** Прокидываем все Outputs из ets-dx-data-grid-extended */
	@Output() dgInstance = new EventEmitter<CustomEvent>();
	@Output() periodChange = new EventEmitter<[Date, Date] | null>();
	@Output() periodLabel = new EventEmitter<string>();
	@Output() stateChange = new EventEmitter<TableState | null>();

	// === INTERNAL STATE ===
	dataSubject = new BehaviorSubject<Any[]>([]);
	loadingSubject = new BehaviorSubject<boolean>(false);

	// === PRIVATE STATE ===
	private dxInstance: Any = null;
	private loadedFields = new Set<string>();
	private loadedRelations = new Set<string>();
	private currentData: Any[] = [];
	private currentPeriodDates: [Date, Date] | null = null; // Текущие даты периода из календаря
	private columnVisibilityChange$ = new Subject<void>();
	private columnsCache: Any[] | null = null;
	private visibilityTimeoutId: Any = null;
	private subscriptions = new Subscription();
	private viewRefs = new Map<HTMLElement, Any>(); // Кэш view refs для очистки (ключ: DOM элемент контейнера)
	private pendingQueries = new Set<Promise<Any>>(); // Отслеживание активных запросов
	private onOptionChangedHandler: ((e: Any) => void) | null = null;
	private onCellPreparedHandler: ((cell: Any) => void) | null = null;
	private initTimeoutId: Any = null;
	private loadDataTimeoutId: Any = null;
	private isDestroyed = false; // Флаг уничтожения компонента

	ngOnInit() {
		// Подписка на изменения видимости столбцов с debounce
		this.columnVisibilityChange$
			.pipe(debounceTime(300), takeUntilDestroyed(this.destroyRef))
			.subscribe(() => this.handleColumnVisibilityChange());
	}

	ngOnDestroy() {
		// Помечаем компонент как уничтоженный
		this.isDestroyed = true;

		// Отменяем все активные запросы (помечаем компонент как уничтоженный)
		this.pendingQueries.clear();

		// Очищаем все таймеры
		if (this.visibilityTimeoutId) {
			clearTimeout(this.visibilityTimeoutId);
			this.visibilityTimeoutId = null;
		}
		if (this.initTimeoutId) {
			clearTimeout(this.initTimeoutId);
			this.initTimeoutId = null;
		}
		if (this.loadDataTimeoutId) {
			clearTimeout(this.loadDataTimeoutId);
			this.loadDataTimeoutId = null;
		}

		// Удаляем обработчики DevExtreme
		if (this.dxInstance) {
			if (this.onOptionChangedHandler) {
				this.dxInstance.option('onOptionChanged', null);
				this.onOptionChangedHandler = null;
			}
			if (this.onCellPreparedHandler) {
				this.dxInstance.option('onCellPrepared', null);
				this.onCellPreparedHandler = null;
			}
		}

		// Очищаем все view refs
		// Примечание: ViewRef создаются каждый раз в onCellPrepared, но мы все равно
		// должны очистить их при уничтожении компонента для предотвращения утечек памяти
		// Однако, так как ViewRef создаются динамически и не кэшируются, нам нужно
		// найти их через DOM или очистить все через ApplicationRef
		// В данном случае, так как мы не кэшируем ViewRef, достаточно просто очистить Map
		this.viewRefs.clear();

		// Отписываемся от всех подписок
		this.subscriptions.unsubscribe();

		// Завершаем Subject
		this.columnVisibilityChange$.complete();

		// Очищаем кэш
		this.columnsCache = null;
		this.dxInstance = null;
	}

	/**
	 * Обработчик события dgInstance от ets-dx-data-grid-extended
	 */
	onDgInstance(event: CustomEvent): void {
		// Очищаем предыдущий таймер если есть
		if (this.initTimeoutId) {
			clearTimeout(this.initTimeoutId);
		}

		this.initTimeoutId = setTimeout(() => {
			this.initTimeoutId = null;

			// Проверяем что компонент еще не уничтожен
			if (this.isDestroyed) {
				return;
			}

			this.dxInstance = event.detail.component;

			// Создаем обработчик для onOptionChanged
			this.onOptionChangedHandler = (e: Any) => {
				if (
					e.fullName &&
					e.fullName.startsWith('columns[') &&
					e.fullName.endsWith('].visible')
				) {
					if (this.visibilityTimeoutId) {
						clearTimeout(this.visibilityTimeoutId);
					}

					this.visibilityTimeoutId = setTimeout(() => {
						this.visibilityTimeoutId = null;
						if (this.dxInstance) {
							// Проверяем что компонент еще жив
							this.columnVisibilityChange$.next();
						}
					}, 50);
				}
			};

			// Подписываемся на изменения видимости столбцов
			this.dxInstance.option('onOptionChanged', this.onOptionChangedHandler);

			// Устанавливаем столбцы, сохраняя cellTpl прямо в объекте колонки
			// DevExtreme сохранит cellTpl в cell.column.cellTpl, как в pricelist-layout
			const columnsWithChooser = this.columns.map(col => ({
				...col,
				showInColumnChooser:
					col.showInColumnChooser !== undefined ? col.showInColumnChooser : true,
				// cellTpl передается напрямую, DevExtreme сохранит его
			}));

			// Создаем обработчик для onCellPrepared
			// Используем тот же подход, что и в pricelist-layout, но с отслеживанием ViewRef для очистки
			this.onCellPreparedHandler = (cell: Any) => {
				if (cell.rowType === 'data' && cell.column?.cellTpl) {
					const container = cell.cellElement;
					if (!container) return;

					// Очищаем старый ViewRef, если он существует для этого контейнера
					const existingViewRef = this.viewRefs.get(container);
					if (existingViewRef) {
						this.app.detachView(existingViewRef);
						existingViewRef.destroy();
						this.viewRefs.delete(container);
					}

					// Очищаем контейнер перед созданием нового view
					// Это важно при скролле, когда DevExtreme переиспользует ячейки
					container.innerHTML = '';

					// Создаём embedded view из нужного template
					// cellTpl берется напрямую из cell.column.cellTpl, как в pricelist-layout
					const viewRef = cell.column.cellTpl.createEmbeddedView({
						$implicit: cell.data, // данные передаём как let-data
					});

					// Присоединяем к change detection
					this.app.attachView(viewRef);

					// Сохраняем ViewRef для последующей очистки
					this.viewRefs.set(container, viewRef);

					// Вставляем DOM элементы в контейнер
					viewRef.rootNodes.forEach((node: Any) => {
						container.appendChild(node);
					});
				}
			};

			// Сначала устанавливаем колонки
			this.dxInstance.option('columns', columnsWithChooser);

			// Затем настраиваем onCellPrepared для кастомных шаблонов
			// Это нужно делать отдельно, чтобы убедиться, что cellTpl сохранился в колонках
			this.dxInstance.option('onCellPrepared', this.onCellPreparedHandler);

			// Устанавливаем начальный dataSource
			this.dxInstance.option('dataSource', this.dataSubject.value);

			// Подписываемся на изменения данных ПЕРЕД загрузкой
			this.subscriptions.add(
				this.dataSubject.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(data => {
					if (this.dxInstance) {
						// Оптимизация: обновляем только если данные действительно изменились
						const currentDataSource = this.dxInstance.option('dataSource');
						if (currentDataSource !== data) {
							this.dxInstance.option('dataSource', data);
						}
					}
					this.data$.emit(data);
				}),
			);

			this.dxInstance.repaint();

			// Загружаем данные после установки столбцов
			if (this.loadDataTimeoutId) {
				clearTimeout(this.loadDataTimeoutId);
			}
			this.loadDataTimeoutId = setTimeout(() => {
				this.loadDataTimeoutId = null;
				if (!this.dxInstance) {
					return;
				}
				const visibleColumns = this.getVisibleColumnsRecursive(this.dxInstance);
				const requiredFields = this.extractFieldsFromColumns(this.columns, visibleColumns);
				this.loadDataWithFields(requiredFields);
			}, 100);

			// Прокидываем событие наружу
			this.dgInstance.emit(event);
		}, 0);
	}

	/**
	 * Прокидываем события от ets-dx-data-grid-extended
	 */
	onPeriodChange(dates: [Date, Date] | null): void {
		this.currentPeriodDates = dates;
		this.periodChange.emit(dates);

		// Если календарь включен и период изменился, перезагружаем данные
		if (this.showCalendar && this.dxInstance && !this.isDestroyed) {
			const visibleColumns = this.getVisibleColumnsRecursive(this.dxInstance);
			const requiredFields = this.extractFieldsFromColumns(this.columns, visibleColumns);
			this.loadDataWithFields(requiredFields);
		}
	}

	onPeriodLabel(label: string): void {
		this.periodLabel.emit(label);
	}

	onStateChange(state: TableState | null): void {
		// Прокидываем событие наружу
		this.stateChange.emit(state);

		// Если state изменился и у нас есть dxInstance, нужно проверить видимые колонки
		// и загрузить данные для новых видимых полей
		if (this.dxInstance && !this.isDestroyed) {
			// Даем время DevExtreme применить state
			setTimeout(() => {
				if (!this.dxInstance || this.isDestroyed) {
					return;
				}

				// Сбрасываем кэш колонок, так как state мог изменить их видимость
				this.columnsCache = null;

				// Получаем видимые колонки после применения state
				const visibleColumns = this.getVisibleColumnsRecursive(this.dxInstance);
				const requiredFields = this.extractFieldsFromColumns(this.columns, visibleColumns);
				const fieldsToLoad = this.getFieldsToLoad(requiredFields);

				// Если есть новые поля для загрузки, загружаем их
				if (fieldsToLoad.length > 0) {
					this.loadAdditionalFields(fieldsToLoad, requiredFields);
				}
			}, 100);
		}
	}

	/**
	 * Получить все видимые столбцы рекурсивно
	 */
	private getVisibleColumnsRecursive(instance: Any): Any[] {
		const allColumns: Any[] = [];

		const columns = this.columnsCache || instance.option('columns') || [];

		if (!this.columnsCache) {
			this.columnsCache = columns;
		}

		let useColumnOption = true;
		try {
			if (typeof instance.getVisibleColumns === 'function') {
				const visibleCols = instance.getVisibleColumns();
				if (visibleCols && visibleCols.length > 0) {
					return visibleCols.filter((col: Any) => col.dataField);
				}
			}
		} catch {
			useColumnOption = true;
		}

		function traverse(columns: Any[], flatIndex: { current: number }) {
			if (!columns) return;
			columns.forEach((col: Any) => {
				let isVisible = true;

				if (useColumnOption) {
					try {
						const visibleOption = instance.columnOption(flatIndex.current, 'visible');
						if (visibleOption !== undefined) {
							isVisible = visibleOption !== false;
						} else {
							isVisible = col.visible !== false;
						}
					} catch {
						isVisible = col.visible !== false;
					}
				} else {
					isVisible = col.visible !== false;
				}

				flatIndex.current++;

				if (isVisible && col.dataField) {
					allColumns.push(col);
				}
				if (col.columns && Array.isArray(col.columns)) {
					traverse(col.columns, flatIndex);
				}
			});
		}

		traverse(columns, { current: 0 });

		if (allColumns.length === 0) {
			function traverseConfig(columns: Any[]) {
				if (!columns) return;
				columns.forEach((col: Any) => {
					if (col.visible !== false && col.dataField) {
						allColumns.push(col);
					}
					if (col.columns && Array.isArray(col.columns)) {
						traverseConfig(col.columns);
					}
				});
			}
			traverseConfig(columns);
		}

		return allColumns;
	}

	/**
	 * Извлечь поля из столбцов и сгруппировать по связям
	 * @param allColumns - все колонки (включая родительские с gql без dataField)
	 * @param visibleColumns - только видимые колонки с dataField (для проверки видимости дочерних)
	 */
	private extractFieldsFromColumns(
		allColumns: Any[],
		visibleColumns: Any[],
	): {
		baseFields: string[];
		relations: Map<string, string>;
	} {
		const relations = new Map<string, string>();
		const baseFieldsSet = new Set<string>();
		// Отслеживаем связи, которые явно определены через gql (нельзя модифицировать)
		const explicitRelations = new Set<string>();
		// Создаем Set видимых dataField для быстрой проверки
		const visibleDataFields = new Set(
			visibleColumns.map((col: Any) => col.dataField).filter(Boolean),
		);

		// Рекурсивная функция для обработки колонок
		const processColumn = (col: Any, parentVisible = true) => {
			// Проверяем видимость текущей колонки
			const isVisible = parentVisible && col.visible !== false;

			// Обрабатываем колонки с gql (даже если нет dataField)
			if (col.gql) {
				// Проверяем, есть ли видимые дочерние колонки
				const hasVisibleChildren =
					col.columns &&
					Array.isArray(col.columns) &&
					col.columns.some((childCol: Any) => {
						return childCol.dataField && visibleDataFields.has(childCol.dataField);
					});

				// Обрабатываем gql только если колонка видна или есть видимые дочерние колонки
				if (isVisible || hasVisibleChildren) {
					const relationMatch = col.gql.match(/^(\w+)\s*\(/);
					if (relationMatch) {
						// Связь с параметрами (например, clientStatDay(filter: ...))
						const relation = relationMatch[1];
						const normalizedGql = col.gql
							.trim()
							.split('\n')
							.map((line: string) => line.trim())
							.join('\n');
						relations.set(relation, normalizedGql);
						// Помечаем как явно определенную (нельзя модифицировать)
						explicitRelations.add(relation);
					} else {
						// Связь без параметров (например, company { ... })
						const relationMatchSimple = col.gql.match(/^(\w+)\s*\{/);
						if (relationMatchSimple) {
							const relation = relationMatchSimple[1];
							const normalizedGql = col.gql
								.trim()
								.split('\n')
								.map((line: string) => line.trim())
								.join('\n');
							relations.set(relation, normalizedGql);
							// Помечаем как явно определенную (нельзя модифицировать)
							explicitRelations.add(relation);
						}
					}
				}
				// Продолжаем обработку дочерних колонок только если колонка видна или есть видимые дочерние
				if (!col.dataField) {
					if (isVisible || hasVisibleChildren) {
						// Рекурсивно обрабатываем дочерние колонки
						if (col.columns && Array.isArray(col.columns)) {
							col.columns.forEach((childCol: Any) =>
								processColumn(childCol, isVisible || hasVisibleChildren),
							);
						}
					}
					return;
				}
			}

			// Если нет dataField и нет gql, пропускаем
			if (!col.dataField) {
				// Рекурсивно обрабатываем дочерние колонки
				if (col.columns && Array.isArray(col.columns)) {
					col.columns.forEach((childCol: Any) => processColumn(childCol, isVisible));
				}
				return;
			}

			// Проверяем видимость дочерних колонок - если колонка не видна, пропускаем
			if (!isVisible || !visibleDataFields.has(col.dataField)) {
				// Рекурсивно обрабатываем дочерние колонки
				if (col.columns && Array.isArray(col.columns)) {
					col.columns.forEach((childCol: Any) => processColumn(childCol, isVisible));
				}
				return;
			}

			const parts = col.dataField.split('.');

			if (parts.length === 1) {
				baseFieldsSet.add(parts[0]);
			} else {
				const relation = parts[0];
				const field = parts.slice(1).join('.');

				// Проверяем, не определена ли уже связь через gql
				// Если связь уже определена через gql (явно указан gql в колонке), не модифицируем её
				if (relations.has(relation)) {
					// Если связь явно определена через gql, пропускаем дочерние колонки
					if (explicitRelations.has(relation)) {
						return;
					}

					const existing = relations.get(relation);
					if (!existing) {
						// Автогенерированная связь БЕЗ id
						relations.set(relation, `${relation} {\n\t\t${field}\n\t}`);
						return;
					}

					// Проверяем, является ли существующий gql явно определенным (не автогенерированным)
					// Автогенерированный gql имеет формат: "relation {\n\t\tfield\n\t}"
					// Явно определенный gql содержит параметры в скобках (например, "relation(filter: ...)")
					// Простая проверка: если после имени связи есть скобка с параметрами, это явно определенный gql
					const relationNameMatch = existing.match(/^(\w+)/);
					if (relationNameMatch) {
						const relationName = relationNameMatch[1];
						// Проверяем, есть ли скобки с параметрами после имени связи
						const hasParamsPattern = new RegExp(`^${relationName}\\s*\\(`);
						if (hasParamsPattern.test(existing)) {
							// Связь уже определена через gql с параметрами, пропускаем дочерние колонки
							return;
						}
					}

					// Проверяем, является ли это автогенерированным gql
					// Автогенерированный формат: начинается с "relation {" без параметров
					const isAutoGenerated = existing.match(/^\w+\s*\{/);
					if (!isAutoGenerated) {
						// Не автогенерированный формат, значит явно определенный, пропускаем
						return;
					}

					// Если это автогенерированная связь, можем добавить поле
					if (
						!existing.includes(`\n\t\t${field}\n`) &&
						!existing.includes(` ${field} `) &&
						!existing.includes(` ${field}\n`)
					) {
						const updated = existing.replace(/\n\t\}/g, `\n\t\t${field}\n\t}`);
						relations.set(relation, updated);
					}
				} else {
					// Автогенерированная связь БЕЗ id
					relations.set(relation, `${relation} {\n\t\t${field}\n\t}`);
				}
			}

			// Рекурсивно обрабатываем дочерние колонки
			if (col.columns && Array.isArray(col.columns)) {
				col.columns.forEach((childCol: Any) => processColumn(childCol, isVisible));
			}
		};

		// Обрабатываем все колонки (включая родительские с gql)
		allColumns.forEach(col => processColumn(col));

		return { baseFields: Array.from(baseFieldsSet), relations };
	}

	/**
	 * Определить какие поля нужно загрузить
	 */
	private getFieldsToLoad(requiredFields: {
		baseFields: string[];
		relations: Map<string, string>;
	}): string[] {
		const toLoad: string[] = [];

		requiredFields.baseFields.forEach(field => {
			if (!this.loadedFields.has(field)) {
				toLoad.push(field);
			}
		});

		requiredFields.relations.forEach((_gql, relation) => {
			if (!this.loadedRelations.has(relation)) {
				toLoad.push(relation);
			}
		});

		return toLoad;
	}

	/**
	 * Построить GraphQL запрос для указанных полей
	 */
	private buildDynamicQuery(
		fields: { baseFields: string[]; relations: Map<string, string> },
		_withFilter = false,
	): Any {
		const baseFieldsList: string[] = [];
		// Добавляем id в родительский запрос, если его нет
		const hasId = fields.baseFields.includes('id');
		if (!hasId) {
			baseFieldsList.push(`\t\t\tid`);
		}
		fields.baseFields.forEach(f => {
			baseFieldsList.push(`\t\t\t${f}`);
		});

		const relationsList: string[] = [];
		fields.relations.forEach(gqlStr => {
			const indented = gqlStr
				.split('\n')
				.map((line: string) => {
					if (line.trim().length === 0) return '';
					return `\t\t\t${line.trim()}`;
				})
				.filter((line: string) => line.length > 0)
				.join('\n');
			relationsList.push(indented);
		});

		const allFields = [...baseFieldsList, ...relationsList]
			.filter(str => str.trim().length > 0)
			.join('\n');

		const queryString = `query ${this.gqlQuery} {
			${this.gqlName} {
				${allFields}
			}
		}`;
		const query = gql(queryString);

		return query;
	}

	/**
	 * Мержить данные
	 * Оптимизировано: избегает лишних копирований
	 */
	private mergeData(newData: Any[]): void {
		if (newData.length === 0) {
			return;
		}

		const dataMap = new Map<number, Any>();

		// Создаем мапу существующих данных (shallow copy только при необходимости)
		this.currentData.forEach(item => {
			dataMap.set(item.id, item);
		});

		// Мержим новые данные
		newData.forEach(newItem => {
			const existing = dataMap.get(newItem.id);
			if (existing) {
				// Глубокий merge только если объекты разные
				dataMap.set(newItem.id, this.deepMerge(existing, newItem));
			} else {
				// Новый элемент
				dataMap.set(newItem.id, newItem);
			}
		});

		// Обновляем данные только если что-то изменилось
		const mergedData = Array.from(dataMap.values());
		// Оптимизация: проверяем изменения более эффективно
		let hasChanges = mergedData.length !== this.currentData.length;
		if (!hasChanges) {
			// Проверяем ссылочное равенство для каждого элемента
			for (let i = 0; i < mergedData.length; i++) {
				if (mergedData[i] !== this.currentData[i]) {
					hasChanges = true;
					break;
				}
			}
		}
		if (hasChanges) {
			this.currentData = mergedData;
			this.dataSubject.next(this.currentData);
		}
	}

	/**
	 * Глубокий merge объектов
	 */
	private deepMerge(target: Any, source: Any): Any {
		if (target === source) {
			return target;
		}

		const result = { ...target };
		const sourceKeys = Object.keys(source);

		for (let i = 0; i < sourceKeys.length; i++) {
			const key = sourceKeys[i];
			const sourceValue = source[key];

			if (sourceValue === null || sourceValue === undefined) {
				continue;
			}

			const targetValue = target[key];

			if (Array.isArray(sourceValue) && Array.isArray(targetValue)) {
				result[key] = sourceValue;
			} else if (
				typeof sourceValue === 'object' &&
				!(sourceValue instanceof Date) &&
				targetValue &&
				typeof targetValue === 'object' &&
				!Array.isArray(targetValue)
			) {
				result[key] = this.deepMerge(targetValue, sourceValue);
			} else {
				result[key] = sourceValue;
			}
		}

		return result;
	}

	/**
	 * Обновить список загруженных полей
	 */
	private updateLoadedFields(
		fieldsToLoad: string[],
		requiredFields: { baseFields: string[]; relations: Map<string, string> },
	): void {
		fieldsToLoad.forEach(field => {
			if (requiredFields.relations.has(field)) {
				this.loadedRelations.add(field);
			} else {
				this.loadedFields.add(field);
			}
		});
	}

	/**
	 * Обработка изменения видимости столбцов
	 */
	private handleColumnVisibilityChange(): void {
		if (!this.dxInstance) {
			return;
		}

		this.columnsCache = null;

		const visibleColumns = this.getVisibleColumnsRecursive(this.dxInstance);
		const requiredFields = this.extractFieldsFromColumns(this.columns, visibleColumns);
		const fieldsToLoad = this.getFieldsToLoad(requiredFields);

		if (fieldsToLoad.length > 0) {
			this.loadAdditionalFields(fieldsToLoad, requiredFields);
		}
	}

	/**
	 * Загрузить дополнительные поля
	 */
	private loadAdditionalFields(
		fieldsToLoad: string[],
		requiredFields: { baseFields: string[]; relations: Map<string, string> },
	): void {
		const itemIds = this.currentData.map((item: Any) => item.id);

		if (itemIds.length === 0) {
			this.loadDataWithFields(requiredFields);
			return;
		}

		const fieldsToLoadMap: { baseFields: string[]; relations: Map<string, string> } = {
			baseFields: ['id'],
			relations: new Map(),
		};

		fieldsToLoad.forEach(field => {
			if (requiredFields.relations.has(field)) {
				const relationGql = requiredFields.relations.get(field);
				if (relationGql) {
					fieldsToLoadMap.relations.set(field, relationGql);
				}
			} else {
				if (field !== 'id') {
					fieldsToLoadMap.baseFields.push(field);
				}
			}
		});

		const query = this.buildDynamicQuery(fieldsToLoadMap, true);

		// Формируем filter с учетом period, если showCalendar === true
		const filter: Any = { ids: itemIds };
		if (this.showCalendar && this.currentPeriodDates) {
			filter.period = this.currentPeriodDates;
		}

		// Создаем промис запроса и отслеживаем его
		const queryPromise = this.apollo
			.query<Any>({
				query,
				variables: {
					filter,
				},
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				// Проверяем что компонент еще жив
				if (this.isDestroyed) {
					this.pendingQueries.delete(queryPromise);
					return;
				}
				this.pendingQueries.delete(queryPromise);

				const data = result?.data?.[this.gqlName];
				if (data) {
					this.mergeData(data);
					this.updateLoadedFields(fieldsToLoad, requiredFields);
				}
			})
			.catch(_error => {
				// Ошибка обрабатывается автоматически Apollo
				if (!this.isDestroyed) {
					this.pendingQueries.delete(queryPromise);
				}
			});

		this.pendingQueries.add(queryPromise);
	}

	/**
	 * Загрузить данные с указанными полями
	 */
	private loadDataWithFields(requiredFields: {
		baseFields: string[];
		relations: Map<string, string>;
	}): Promise<void> {
		this.loadingSubject.next(true);
		this.loading$.emit(true);

		// Если showCalendar === true и есть period, используем filter
		const useFilter = this.showCalendar && !!this.currentPeriodDates;
		const query = this.buildDynamicQuery(requiredFields, useFilter);

		// Формируем variables с учетом period, если нужно
		const variables: Any = {};
		if (useFilter && this.currentPeriodDates) {
			variables.filter = { period: this.currentPeriodDates };
		}

		// Создаем промис запроса и отслеживаем его
		const queryPromise = this.apollo
			.query<Any>({
				query,
				...(Object.keys(variables).length > 0 ? { variables } : {}),
				fetchPolicy: 'network-only',
			})
			.toPromise()
			.then(result => {
				// Проверяем что компонент еще жив
				if (this.isDestroyed) {
					this.pendingQueries.delete(queryPromise);
					return Promise.resolve();
				}
				this.pendingQueries.delete(queryPromise);

				const data = result?.data?.[this.gqlName] || [];
				this.currentData = data;
				this.dataSubject.next(this.currentData);

				const allFields: string[] = [
					...requiredFields.baseFields,
					...Array.from(requiredFields.relations.keys()),
				];
				this.updateLoadedFields(allFields, requiredFields);

				this.loadingSubject.next(false);
				this.loading$.emit(false);
				return Promise.resolve();
			})
			.catch(_error => {
				if (!this.isDestroyed) {
					this.pendingQueries.delete(queryPromise);
					this.loadingSubject.next(false);
					this.loading$.emit(false);
				}
				return Promise.resolve();
			});

		this.pendingQueries.add(queryPromise);
		return queryPromise;
	}

	/**
	 * Вспомогательная функция для капитализации первой буквы
	 */
	private capitalizeFirst(str: string): string {
		return str.charAt(0).toUpperCase() + str.slice(1);
	}

	/**
	 * Публичный метод для обновления данных таблицы через GraphQL запрос
	 */
	public refresh(): void {
		if (!this.dxInstance || this.isDestroyed) {
			return;
		}

		// Получаем видимые колонки
		const visibleColumns = this.getVisibleColumnsRecursive(this.dxInstance);
		// Извлекаем поля из колонок
		const requiredFields = this.extractFieldsFromColumns(this.columns, visibleColumns);
		// Загружаем данные с указанными полями
		this.loadDataWithFields(requiredFields);
	}
}
