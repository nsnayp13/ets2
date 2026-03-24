import {
	Component,
	CUSTOM_ELEMENTS_SCHEMA,
	EventEmitter,
	Output,
	ChangeDetectionStrategy,
	OnInit,
	OnDestroy,
	inject,
} from '@angular/core';
import { LazyLoadingScriptService } from '@shared/services/lazy-loading-scripts.service';

/**
 * Дефолтные настройки для DevExtreme DataGrid
 */
const DEFAULT_DX_SETTINGS = {
	allowColumnResizing: true,
	selection: { mode: 'single' },
	height: '100%',
	showBorders: false,
	filterSyncEnabled: true,
	columnResizingMode: 'nextColumn',
	columnFixing: { enabled: true },
	columnChooser: { enabled: true, mode: 'select' },
	export: { enabled: true },

	headerFilter: { visible: true, allowSearch: true },
	filterRow: { visible: true, applyFilter: 'auto' },
	groupPanel: { visible: true },
	grouping: { autoExpandAll: false },
	searchPanel: { visible: true, width: 240 },
	scrolling: { mode: 'virtual' },
};

/**
 * Компонент-обертка для DevExtreme DataGrid Web Component
 * Обеспечивает типобезопасный интерфейс для работы с таблицей
 * Автоматически загружает необходимые скрипты и применяет дефолтные настройки
 */
@Component({
	selector: 'ui-dx-data-grid',
	templateUrl: './dx-data-grid.component.html',
	styleUrls: ['./dx-data-grid.component.css'],
	standalone: true,
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
/** Это чистая обертка для devextereme для lazyLoad скриптов с предустановленными настройками.*/
export class DxDataGridComponent implements OnInit, OnDestroy {
	private lazyLoadScriptService = inject(LazyLoadingScriptService);
	private static scriptsInitStarted = false;
	private applyDefaultOptionsTimerId: ReturnType<typeof setTimeout> | null = null;

	/**
	 * Событие инициализации экземпляра DataGrid
	 * Возвращает объект с detail.component для дальнейшей настройки
	 * Автоматически применяются дефолтные настройки
	 */
	@Output() dgInstance = new EventEmitter<CustomEvent>();

	ngOnInit(): void {
		if (DxDataGridComponent.scriptsInitStarted) {
			return;
		}
		DxDataGridComponent.scriptsInitStarted = true;

		// Загружаем скрипты DevExtreme
		this.lazyLoadScriptService
			.loadScript('./assets/web-components/dev-extreme/browser/main.js')
			.subscribe();
		this.lazyLoadScriptService
			.loadCSS('./assets/web-components/dev-extreme/browser/styles.css')
			.subscribe();
	}

	ngOnDestroy(): void {
		if (this.applyDefaultOptionsTimerId !== null) {
			clearTimeout(this.applyDefaultOptionsTimerId);
			this.applyDefaultOptionsTimerId = null;
		}
	}

	/**
	 * Обработчик события dgInstance от web component
	 * Применяет дефолтные настройки и пробрасывает событие наружу
	 */
	onDgInstance(event: Event): void {
		if (this.applyDefaultOptionsTimerId !== null) {
			clearTimeout(this.applyDefaultOptionsTimerId);
			this.applyDefaultOptionsTimerId = null;
		}

		const customEvent = event as CustomEvent;
		const component = customEvent.detail?.component;

		// Применяем дефолтные настройки к экземпляру DataGrid (SPA: не оставлять таймер после destroy)
		this.applyDefaultOptionsTimerId = setTimeout(() => {
			this.applyDefaultOptionsTimerId = null;
			if (!component) return;
			try {
				component.option(DEFAULT_DX_SETTINGS);
			} catch {
				// виджет уже размонтирован
			}
		}, 0);

		// Пробрасываем событие наружу для дополнительной настройки
		this.dgInstance.emit(customEvent);
	}
}
