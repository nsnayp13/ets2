import {
	Component,
	EventEmitter,
	Output,
	Input,
	ChangeDetectionStrategy,
	ViewChild,
	TemplateRef,
	Injector,
	ViewContainerRef,
	signal,
	inject,
	OnInit,
	OnDestroy,
	effect,
} from '@angular/core';
import { DxDataGridComponent } from '@ui/components/dx-datagrid';
import { DatePicker } from 'primeng/datepicker';
import { Popover } from 'primeng/popover';
import { Button } from 'primeng/button';
import { Tooltip } from 'primeng/tooltip';
import { FormsModule } from '@angular/forms';
import { TableStateService } from './services/table-state.service';
import { TableState, SaveTableStateInput } from './models/table-state.interface';
import { PERIOD_OPTIONS, PeriodOption, Period, periodToDate } from '@ets/types/ts';
import { CommonModule } from '@angular/common';
import { Select } from 'primeng/select';
import { InputText } from 'primeng/inputtext';
import { Checkbox } from 'primeng/checkbox';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
@Component({
	selector: 'ets-dx-data-grid-extended',
	templateUrl: './dx-data-grid-extended.component.html',
	styleUrls: ['./dx-data-grid-extended.component.css'],
	standalone: true,
	changeDetection: ChangeDetectionStrategy.OnPush,
	imports: [
		CommonModule,
		DxDataGridComponent,
		DatePicker,
		Popover,
		Button,
		Tooltip,
		FormsModule,
		Select,
		InputText,
		Checkbox,
	],
	host: {
		class: 'calendar-theme-compact',
	},
})
/** Это чистая обертка расширенная, с календарем, сохраненными настройкми. Таблица из админки в общем. Если нужна просто таблица то это ui-dx-data-grid*/
export class DxDataGridExtendedComponent implements OnInit, OnDestroy {
	dxId: string = this.generateUniqueId();

	private stateService = inject(TableStateService);
	private dxInstance: Any = null;
	/** Пара begin/end custom loading на текущем dxInstance — без лишнего end до первого begin */
	private dxCustomLoadingActive = false;
	/**
	 * true, если в шаблоне есть [loading] — тогда оверлей + begin/end в DX.
	 * Signal — для шаблона (OnPush) и единой проверки.
	 */
	readonly loadingFromParent = signal(false);
	private customTemplateViewRef: Any = null;
	private injector = inject(Injector);
	/** Отмена отложенной настройки тулбара при повторном dgInstance */
	private toolbarSetupTimerId: ReturnType<typeof setTimeout> | null = null;
	/** Повторная вставка кнопок в тулбар без option(onContentReady) — у WC ломается _contentReadyAction при repaint/option({...}) */
	private toolbarDomObserver: MutationObserver | null = null;
	private toolbarDomObserverDebounceId: ReturnType<typeof setTimeout> | null = null;

	constructor() {
		// Эмитим событие при изменении selectedDates
		effect(() => {
			const dates = this.selectedDates();
			if (dates && dates.length === 2) {
				this.periodChange.emit(dates);
			}
		});

		// Триггерим change detection когда меняется loading
		// effect(() => {
		// 	const loading = this.isLoading();
		// 	console.log('[DX Extended] isLoading signal changed:', loading);
		// 	if (this.customTemplateViewRef) {
		// 		console.log('[DX Extended] Triggering detectChanges for custom template');
		// 		this.customTemplateViewRef.detectChanges();
		// 	}
		// });
	}

	ngOnInit(): void {
		// Загружаем состояния если указано имя таблицы
		if (this.tableName) {
			this.loadStates();
		}

		// Инициализируем период по умолчанию (если передан через @Input, то используем его)
		this.selectPeriod(this.period ?? Period.TODAY);
	}

	ngOnDestroy(): void {
		if (this.toolbarSetupTimerId !== null) {
			clearTimeout(this.toolbarSetupTimerId);
			this.toolbarSetupTimerId = null;
		}
		this.teardownToolbarDomObserver();
	}

	// === INPUTS ===
	@Input() showCalendar = false; // показывать календарь/период
	@Input() showStateManager = true; // показывать управление стейтами
	@Input() size: 'sm' | 'lg' = 'sm'; // размер таблицы: sm = компактная, lg = обычная
	@Input() tableName?: string; // ключ таблицы для сохранения стейтов
	@Input() keyExpr = 'id'; // ключевое поле для таблицы
	@Input() set loading(value: boolean) {
		this.loadingFromParent.set(true);
		this.isLoading.set(value);
		this.updateDxLoading(value);
		this.scheduleDxLoadingSync();
	}

	/**
	 * Подсказка периода: если задан, компонент при инициализации выставит этот период по умолчанию.
	 */
	@Input() period?: Period; // Предустановленная подсказка периода

	@Input() set initialStateId(id: number | undefined) {
		if (id && this.tableName) {
			this.loadAndApplyState(id);
		}
	}

	/**
	 * Конфигурация кнопки "Создать"
	 * Если передан, кнопка будет отображаться в toolbar таблицы
	 */
	@Input() createButtonConfig?: {
		label?: string;
		callback?: () => void;
	};

	/**
	 * Конфигурация кнопки "Обновить"
	 * Если передан, кнопка отображается в toolbar и по клику вызывается callback с текущим периодом из календаря
	 */
	@Input() refreshButtonConfig?: {
		label?: string;
		/** callback(period) — period = текущие даты из календаря [start, end] или null */
		callback?: (period: [Date, Date] | null) => void;
	};

	// === OUTPUTS ===
	@Output() dgInstance = new EventEmitter<CustomEvent>();
	/**
	 * Только для получения фактических дат периода (начало, конец)
	 */
	@Output() periodChange = new EventEmitter<[Date, Date] | null>(); // изменение периода (только даты)
	/**
	 * Текстовая метка периода: название предустановленного периода или форматированный диапазон дат
	 * Например: "Сегодня" или "2 окт 2025 - 4 окт 2025" для кастомного диапазона
	 */
	@Output() periodLabel = new EventEmitter<string>();
	@Output() stateChange = new EventEmitter<TableState | null>(); // изменение стейта

	// === LOADING STATE ===
	/**
	 * По умолчанию true: блокируем тулбар до появления грида.
	 * Оверлей — только при явном [loading], см. loadingFromParent.
	 */
	isLoading = signal<boolean>(true);

	// === PERIOD STATE ===
	periodOptions: PeriodOption[] = PERIOD_OPTIONS;
	selectedPeriodType = signal<Period | null>(Period.TODAY);
	selectedDates = signal<[Date, Date] | null>(null);

	// === TABLE STATE ===
	states = signal<TableState[]>([]);
	activeState = signal<TableState | null>(null);
	newStateName = signal<string>('');
	newStateShared = signal<boolean>(false);

	// === CALENDAR STATE ===
	calendarValue = signal<Date[] | null>(null);
	// === LABEL STATE ===
	periodLabelText = signal<string>('');

	@ViewChild('customTemplate', { static: false }) customTemplate!: TemplateRef<Any>;
	@ViewChild('popover', { static: false }) popover!: Popover;
	@ViewChild('datepicker', { static: false }) datepicker!: DatePicker;

	// Настройки календаря
	calendarConfig = {
		numberOfMonths: 2,
		defaultDate: new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1), // Показываем предыдущий месяц первым
		showIcon: true,
		showButtonBar: true,
		showTime: false,
		showSeconds: false,
		hourFormat: '24' as const,
		dateFormat: 'dd.mm.yy',
		placeholder: 'Выберите дату',
	};

	// === PERIOD METHODS ===
	/**
	 * Выбрать предустановленный период
	 */
	selectPeriod(type: Period): void {
		this.selectedPeriodType.set(type);
		const dates = periodToDate(type);

		// Обновляем визуальное представление календаря
		if (dates && dates.length === 2) {
			this.calendarValue.set([dates[0], dates[1]]);
		}

		// Устанавливаем selectedDates с временем
		const startDate = new Date(dates[0]);
		startDate.setHours(0, 0, 0, 0);

		const endDate = new Date(dates[1]);
		endDate.setHours(23, 59, 59, 999);

		this.selectedDates.set([startDate, endDate]);
		// Событие periodChange вызовется автоматически через effect
		this.emitPeriodLabel();
	}

	/**
	 * Открыть календарь для ручного выбора
	 */
	openCalendar(event: Event): void {
		this.popover.toggle(event);
	}

	/**
	 * Обработка выбора даты в календаре через ngModel
	 */
	onCalendarValueChange(value: Date[] | null): void {
		if (!value || value.length === 0) {
			return;
		}

		// При ручном выборе дат сбрасываем выбранный период
		this.selectedPeriodType.set(null);

		if (value.length === 2 && value[0] && value[1]) {
			// Выбраны две даты - устанавливаем диапазон
			const startDate = new Date(value[0]);
			startDate.setHours(0, 0, 0, 0);

			const endDate = new Date(value[1]);
			endDate.setHours(23, 59, 59, 999);

			this.selectedDates.set([startDate, endDate]);
			// Событие periodChange вызовется автоматически через effect
			this.emitPeriodLabel();
		} else if (value.length === 1 && value[0]) {
			// Выбрана только одна дата - создаем диапазон для одного дня
			const startDate = new Date(value[0]);
			startDate.setHours(0, 0, 0, 0);

			const endDate = new Date(value[0]);
			endDate.setHours(23, 59, 59, 999);

			this.selectedDates.set([startDate, endDate]);
			// Событие periodChange вызовется автоматически через effect
			this.emitPeriodLabel();
		}
	}

	// === STATE METHODS ===
	/**
	 * Загрузить все состояния для таблицы
	 */
	private loadStates(): void {
		if (!this.tableName) return;

		this.stateService.getStates({ tableName: this.tableName }).subscribe(states => {
			this.states.set(states);
		});
	}

	/**
	 * Загрузить и применить конкретное состояние
	 */
	private loadAndApplyState(stateId: number): void {
		const state = this.states().find(s => s.id === stateId);
		if (state) {
			this.applyState(state);
		}
	}

	/**
	 * Применить состояние к таблице
	 */
	applyState(state: TableState): void {
		// Применяем состояние DevExtreme
		if (this.dxInstance) {
			const parsedState = JSON.parse(state.dxState);
			this.dxInstance.state(parsedState);
		}

		// Применяем период если есть
		if (state.dateSuggestType) {
			this.selectPeriod(state.dateSuggestType);
		}

		this.activeState.set(state);
		this.stateChange.emit(state);
	}

	/**
	 * Сохранить текущее состояние таблицы
	 */
	saveCurrentState(name: string, shared = false): void {
		if (!this.tableName || !name.trim()) return;

		// Получаем текущее состояние DevExtreme
		const dxState = this.dxInstance?.state() || {};

		const input: SaveTableStateInput = {
			tableName: this.tableName,
			name: name.trim(),
			dxState: JSON.stringify(dxState),
			dateSuggestType: this.selectedPeriodType() || null,
			shared,
		};

		this.stateService.saveState(input).subscribe(newState => {
			this.states.update(states => [...states, newState]);
			this.activeState.set(newState);
			this.stateChange.emit(newState);
			this.newStateName.set('');
			this.newStateShared.set(false);
		});
	}

	/**
	 * Удалить состояние
	 */
	deleteState(state: TableState): void {
		if (!this.tableName) return;

		this.stateService.deleteState(state.id, this.tableName).subscribe(() => {
			this.states.update(states => states.filter(s => s.id !== state.id));
			if (this.activeState()?.id === state.id) {
				this.activeState.set(null);
				this.stateChange.emit(null);
			}
		});
	}

	onDgInstance(event: Any): void {
		const customEvent = event as CustomEvent;
		const nextInstance = customEvent.detail?.component ?? null;
		if (nextInstance !== this.dxInstance) {
			this.dxCustomLoadingActive = false;
			this.teardownToolbarDomObserver();
		}
		this.dxInstance = nextInstance;

		// Настраиваем обработчик клика на строку для выбора только одной строки
		if (this.dxInstance) {
			this.dxInstance.option('onRowClick', (e: Any) => {
				// Снимаем выделение со всех строк
				this.dxInstance.deselectAll();
				// Выбираем только кликнутую строку
				this.dxInstance.selectRows([e.key], false);
			});

			// Включаем selection mode если еще не включен
			this.dxInstance.option('selection', { mode: 'multiple' });
		}

		if (this.loadingFromParent()) {
			// Сразу + отложенно: ui-dx-data-grid кладёт option(DEFAULT) в setTimeout(0) и может сбросить custom loading
			this.updateDxLoading(this.isLoading());
			this.scheduleDxLoadingSync();
		} else {
			// Без [loading] не трогаем DX overlay; снимаем блок с кнопок после инициализации грида
			this.isLoading.set(false);
		}

		this.dgInstance.emit(customEvent);

		if (this.toolbarSetupTimerId !== null) {
			clearTimeout(this.toolbarSetupTimerId);
			this.toolbarSetupTimerId = null;
		}

		const instanceAtSchedule = this.dxInstance;
		// Инъекция после того как родитель успел вызвать dx.option() (setTimeout(0))
		this.toolbarSetupTimerId = setTimeout(() => {
			this.toolbarSetupTimerId = null;
			if (!this.dxInstance || this.dxInstance !== instanceAtSchedule) {
				return;
			}

			this.injectCustomToolbar();
			this.setupToolbarDomObserver(instanceAtSchedule);
		}, 300);
	}

	private teardownToolbarDomObserver(): void {
		if (this.toolbarDomObserverDebounceId !== null) {
			clearTimeout(this.toolbarDomObserverDebounceId);
			this.toolbarDomObserverDebounceId = null;
		}
		if (this.toolbarDomObserver) {
			this.toolbarDomObserver.disconnect();
			this.toolbarDomObserver = null;
		}
	}

	/** Мутации только в области строк (virtual scroll) — не трогаем тулбар, пропускаем */
	private isMutationOnlyInRowsView(mutations: MutationRecord[]): boolean {
		return (
			mutations.length > 0 &&
			mutations.every(m => {
				const t = m.target;
				const el =
					t.nodeType === Node.ELEMENT_NODE
						? (t as Element)
						: t.parentElement;
				return el ? !!el.closest('.dx-datagrid-rowsview') : false;
			})
		);
	}

	private setupToolbarDomObserver(instanceAtSchedule: Any): void {
		this.teardownToolbarDomObserver();
		const root = document.getElementById(this.dxId);
		if (!root) return;

		this.toolbarDomObserver = new MutationObserver(mutations => {
			if (this.dxInstance !== instanceAtSchedule) return;
			if (this.isMutationOnlyInRowsView(mutations)) return;
			if (this.toolbarDomObserverDebounceId !== null) {
				clearTimeout(this.toolbarDomObserverDebounceId);
			}
			this.toolbarDomObserverDebounceId = setTimeout(() => {
				this.toolbarDomObserverDebounceId = null;
				if (this.dxInstance !== instanceAtSchedule) return;
				const el = document.getElementById(this.dxId);
				const after = el?.querySelector('.dx-toolbar-after');
				// Уже вставлено — не пересоздаём (иначе кнопки ререндерятся и клик не доходит)
				if (after?.querySelector('.custom-toolbar-template')) return;
				this.injectCustomToolbar();
			}, 80);
		});

		this.toolbarDomObserver.observe(root, { childList: true, subtree: true });
	}

	/** Снова подписаться на DOM после своих правок, чтобы не зациклиться на собственных мутациях */
	private reconnectToolbarObserverAfterInject(): void {
		const obs = this.toolbarDomObserver;
		if (!obs) return;
		queueMicrotask(() => {
			if (this.toolbarDomObserver !== obs || !this.dxInstance) return;
			const root = document.getElementById(this.dxId);
			if (!root) return;
			try {
				obs.observe(root, { childList: true, subtree: true });
			} catch {
				// уже observe
			}
		});
	}

	/** Вставка кастомного тулбара (Создать, Обновить, Настройки) в .dx-toolbar-after. Дубли по MutationObserver при перерисовке DX. */
	private injectCustomToolbar(): void {
		if (!this.dxInstance || !this.customTemplate) return;

		if (this.toolbarDomObserverDebounceId !== null) {
			clearTimeout(this.toolbarDomObserverDebounceId);
			this.toolbarDomObserverDebounceId = null;
		}
		this.toolbarDomObserver?.disconnect();

		const componentElement = document.getElementById(this.dxId);
		const toolbarAfter = componentElement?.querySelector('.dx-toolbar-after');
		if (!toolbarAfter) {
			this.reconnectToolbarObserverAfterInject();
			return;
		}

		const existingContainers = toolbarAfter.querySelectorAll('.custom-toolbar-template');
		if (existingContainers.length === 1) {
			this.reconnectToolbarObserverAfterInject();
			return;
		}

		existingContainers.forEach(container => {
			const viewRef = (container as Any)._viewRef;
			if (viewRef) viewRef.destroy();
			container.remove();
		});

		const container = document.createElement('div');
		container.className = 'custom-toolbar-template';
		toolbarAfter.appendChild(container);
		const viewContainerRef = this.createViewContainerForElement(container);
		const viewRef = viewContainerRef.createEmbeddedView(this.customTemplate);
		this.customTemplateViewRef = viewRef;
		viewRef.detectChanges();
		viewRef.rootNodes.forEach((node: Node) => {
			if (node.nodeType === Node.ELEMENT_NODE) container.appendChild(node);
		});
		(container as Any)._viewRef = viewRef;

		this.reconnectToolbarObserverAfterInject();
	}

	private createViewContainerForElement(element: HTMLElement): ViewContainerRef {
		const viewContainerRef = this.injector.get(ViewContainerRef);
		(viewContainerRef as Any)._element = element;
		return viewContainerRef;
	}

	clickBtn(event: Event) {
		this.popover.toggle(event);
	}

	/**
	 * Обработчик клика на кнопку "Создать"
	 */
	onCreateButtonClick(): void {
		if (this.createButtonConfig?.callback) {
			this.createButtonConfig.callback();
		}
	}

	/**
	 * Обработчик клика на кнопку "Обновить" — передаём в callback текущие даты из календаря
	 */
	onRefreshButtonClick(): void {
		if (this.refreshButtonConfig?.callback) {
			const period = this.selectedDates() ?? null;
			this.refreshButtonConfig.callback(period);
		}
	}

	/**
	 * Получить label периода по его типу
	 */
	getPeriodLabel(periodType: Period | string | null | undefined): string {
		if (!periodType) return '';
		// Преобразуем строку в enum если нужно
		const periodEnum = typeof periodType === 'string' ? (periodType as Period) : periodType;
		const option = this.periodOptions.find(opt => opt.type === periodEnum);
		return option?.label || '';
	}

	/**
	 * Эмитит текстовую метку периода
	 */
	private emitPeriodLabel(): void {
		const type = this.selectedPeriodType();
		if (type) {
			const label = this.getPeriodLabel(type);
			this.periodLabelText.set(label);
			this.periodLabel.emit(label);
			return;
		}
		const dates = this.selectedDates();
		if (dates && dates[0] && dates[1]) {
			const start = dates[0];
			const end = dates[1];
			const sameDay =
				start.getFullYear() === end.getFullYear() &&
				start.getMonth() === end.getMonth() &&
				start.getDate() === end.getDate();
			const label = sameDay
				? this.formatDateRu(start)
				: `${this.formatDateRu(start)} - ${this.formatDateRu(end)}`;
			this.periodLabelText.set(label);
			this.periodLabel.emit(label);
			return;
		}
		this.periodLabelText.set('');
		this.periodLabel.emit('');
	}

	private formatDateRu(date: Date): string {
		const months = [
			'янв',
			'фев',
			'мар',
			'апр',
			'май',
			'июн',
			'июл',
			'авг',
			'сен',
			'окт',
			'ноя',
			'дек',
		];
		const d = date.getDate();
		const m = months[date.getMonth()];
		const y = date.getFullYear();
		return `${d} ${m} ${y}`;
	}

	private generateUniqueId(): string {
		return 'dx-grid-' + Math.random().toString(36).substr(2, 9) + '-' + Date.now();
	}

	/**
	 * Обновить состояние loading в DevExtreme таблице
	 */
	/**
	 * Повторно применить loading к DX после микрозадач / следующего кадра (после option() из ui-dx-data-grid).
	 */
	private scheduleDxLoadingSync(): void {
		if (!this.loadingFromParent()) return;
		const sync = (): void => {
			if (!this.dxInstance) return;
			this.updateDxLoading(this.isLoading());
		};
		queueMicrotask(sync);
		setTimeout(sync, 0);
		setTimeout(sync, 50);
	}

	private updateDxLoading(loading: boolean): void {
		if (!this.loadingFromParent() || !this.dxInstance) return;
		if (loading) {
			if (!this.dxCustomLoadingActive) {
				this.dxInstance.beginCustomLoading();
				this.dxCustomLoadingActive = true;
			}
		} else if (this.dxCustomLoadingActive) {
			this.dxInstance.endCustomLoading();
			this.dxCustomLoadingActive = false;
		}
	}
}
