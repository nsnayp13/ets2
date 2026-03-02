import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	inject,
	OnDestroy,
	OnInit,
	TemplateRef,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Apollo } from 'apollo-angular';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ApplicationRef } from '@angular/core';
import { BehaviorSubject, Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { DxDataGridExtendedComponent } from '../../../../shared/components/dx-datagrid-extended/dx-data-grid-extended.component';
import { HtmlAudioPlayerComponent } from '../../../../shared/components/html-audio-player/html-audio-player.component';
import { Period } from '@ets/types/ts';
import { environment } from '../../../../../environments/environment';
import {
	GET_CALLS,
	GetCallsQueryResult,
	mapCallToRow,
	CallRow,
} from './calls-page.graphql';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const CALLS_COLUMNS: Any[] = [
	{ dataField: 'id', caption: 'ID', dataType: 'number', visible: true, width: 80 },
	{ dataField: 'userShortName', caption: 'Сотрудник', width: 120 },
	{ dataField: 'phoneNumber', caption: 'Телефон', width: 130 },
	{ dataField: 'ext', caption: 'Доб.', dataType: 'number', width: 70 },
	{ dataField: 'providerTitle', caption: 'Провайдер', width: 100 },
	{ dataField: 'duration', caption: 'Длит.', dataType: 'number', width: 80 },
	{ dataField: 'clientCompanyName', caption: 'Компания клиента', minWidth: 180 },
	{ dataField: 'responsibleSectionTitle', caption: 'Секция отв.', width: 120 },
	{ dataField: 'responsibleDepartmentTitle', caption: 'Отдел отв.', width: 120 },
	{ dataField: 'dateCreate', caption: 'Дата', dataType: 'datetime', width: 150 },
	{ dataField: 'linkRecordFullUrl', caption: 'Ссылка на запись', minWidth: 220 },
];

function getTodayPeriod(): [Date, Date] {
	const start = new Date();
	start.setHours(0, 0, 0, 0);
	const end = new Date();
	end.setHours(23, 59, 59, 999);
	return [start, end];
}

@Component({
	selector: 'ets-calls-page',
	standalone: true,
	imports: [CommonModule, DxDataGridExtendedComponent, HtmlAudioPlayerComponent],
	templateUrl: './calls-page.component.html',
	styleUrl: './calls-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallsPageComponent implements OnInit, OnDestroy {
	@ViewChild('playCellTpl', { static: true }) playCellTpl!: TemplateRef<Any>;
	@ViewChild(HtmlAudioPlayerComponent) audioPlayer!: HtmlAudioPlayerComponent;

	private apollo = inject(Apollo);
	private cdr = inject(ChangeDetectorRef);
	private appRef = inject(ApplicationRef);
	private router = inject(Router);
	private route = inject(ActivatedRoute);
	private location = inject(Location);
	private fragmentSub?: Subscription;

	/** Период по умолчанию — сегодня */
	period = Period.TODAY;
	/** Текущий период для запроса */
	currentPeriod: [Date, Date] = getTodayPeriod();

	callsData: CallRow[] = [];
	callsData$ = new BehaviorSubject<CallRow[]>([]);
	loading = true;
	private dxInstance: Any = null;

	/** Фиксированный плеер: текущий URL и инфо о звонке */
	currentAudioUrl: string | null = null;
	currentPlayingId: string | null = null;
	currentCallInfo: { phoneNumber?: string; userName?: string; date?: string; duration?: number } | null = null;
	/** Флаг для плеера: запустить по canplay (работает при первом клике, когда плеера ещё нет в DOM) */
	autoplayWhenReady = false;

	get columns(): Any[] {
		const cols = [...CALLS_COLUMNS];
		const playCol = {
			dataField: 'linkRecord',
			caption: '',
			width: 50,
			allowFiltering: false,
			allowSorting: false,
			cellTpl: this.playCellTpl,
		};
		cols.unshift(playCol);
		return cols;
	}

	getAudioUrl(linkRecord: string | null | undefined): string | null {
		if (!linkRecord) return null;
		const baseUrl = environment.apiUrlImages?.replace(/\/$/, '') ?? '';
		const cleanPath = linkRecord.startsWith('/') ? linkRecord : `/${linkRecord}`;
		return `${baseUrl}${cleanPath}`;
	}

	onPlayClick(row: CallRow): void {
		if (!row.linkRecord) return;
		const url = this.getAudioUrl(row.linkRecord);
		if (!url) return;

		const isSameRow = this.currentPlayingId === row.id;
		if (isSameRow) {
			this.audioPlayer?.togglePlay();
			this.repaintGrid();
			return;
		}

		this.currentPlayingId = row.id;
		this.currentCallInfo = {
			phoneNumber: row.phoneNumber ?? undefined,
			userName: row.userShortName ?? undefined,
			date: row.dateCreate ?? undefined,
			duration: row.duration ?? undefined,
		};
		// Единый паттерн «один клик»: intent до URL, URL в след. тике (как в истории клиента)
		this.audioPlayer?.schedulePlayWhenReady();
		this.autoplayWhenReady = true;
		this.cdr.markForCheck();
		setTimeout(() => {
			this.currentAudioUrl = url;
			this.cdr.markForCheck();
			setTimeout(() => {
				this.autoplayWhenReady = false;
				this.cdr.markForCheck();
			}, 0);
		}, 0);
		this.repaintGrid();
	}

	/** Вызов после старта воспроизведения — одна перерисовка грида для иконки play/pause */
	onPlayerStarted(): void {
		this.repaintGrid();
	}

	onPlayerStopped(): void {
		this.currentPlayingId = null;
		this.currentAudioUrl = null;
		this.currentCallInfo = null;
		this.cdr.markForCheck();
		this.repaintGrid();
	}

	private repaintGridTimer: ReturnType<typeof setTimeout> | null = null;
	private readonly REPAINT_DEBOUNCE_MS = 80;

	/** Обновить отрисовку грида (иконка play/pause); дебаунс, чтобы не перерисовывать по несколько раз */
	private repaintGrid(): void {
		if (this.repaintGridTimer != null) clearTimeout(this.repaintGridTimer);
		this.repaintGridTimer = setTimeout(() => {
			this.repaintGridTimer = null;
			this.dxInstance?.repaint?.();
		}, this.REPAINT_DEBOUNCE_MS);
	}

	/** Сейчас играет ли эта строка (для иконки паузы) */
	isRowPlaying(row: CallRow): boolean {
		if (!row?.id) return false;
		const isCurrent = String(this.currentPlayingId) === String(row.id);
		const playing = this.audioPlayer ? this.audioPlayer.isPlaying() : this.currentAudioUrl != null && isCurrent;
		return isCurrent && !!playing;
	}

	/** Название текущего звонка для плеера */
	getCurrentCallTitle(): string {
		const id = this.currentPlayingId;
		if (!id) return '';
		const row = this.callsData.find(r => String(r.id) === String(id));
		if (!row) return '';
		return row.phoneNumber ?? row.userShortName ?? 'Звонок';
	}

	/** Полный URL ссылки на звонок (pathname + #call-id), чтобы при открытии в новой вкладке работал якорь */
	getCallLinkHref(): string | null {
		if (!this.currentPlayingId) return null;
		let path =
			typeof window !== 'undefined' && window.location?.pathname
				? window.location.pathname
				: this.router.url.split('?')[0] || '';
		if (!path.startsWith('/')) path = '/' + path;
		return path + '#call-' + this.currentPlayingId;
	}

	/** Скролл к строке звонка (клик «Перейти к записи» в плеере) — как во вкладке history: всегда ставим хеш в URL и скроллим к элементу по id */
	scrollToCall = (event: Event, callId: string | null): void => {
		if (event) event.preventDefault();
		if (!callId) return;
		const path = (this.router.url.split('?')[0] || '').split('#')[0] || '';
		this.location.replaceState(path + '#call-' + callId);
		this.scrollToCallAndHighlight(callId);
	};

	/** Как в history: найти элемент по id call-{id}, скролл и подсветка — срабатывает при каждом клике */
	private scrollToCallAndHighlight(callId: string): void {
		const elementId = 'call-' + callId;
		let el: HTMLElement | null = document.getElementById(elementId);
		if (!el) {
			const host = this.dxInstance?.element?.() ?? this.dxInstance?.element;
			const root = (host?.shadowRoot ?? host) as Element | undefined;
			el = root?.querySelector?.('[id="' + elementId + '"]') as HTMLElement ?? null;
		}
		if (el) {
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			document.querySelectorAll('.row-highlight-anchor').forEach(n => {
				n.classList.remove('row-highlight-anchor');
				(n as HTMLElement).style.backgroundColor = '';
			});
			const host = this.dxInstance?.element?.() ?? this.dxInstance?.element;
			if (host?.shadowRoot) {
			host.shadowRoot.querySelectorAll('.row-highlight-anchor').forEach((n: Element) => {
				n.classList.remove('row-highlight-anchor');
				(n as HTMLElement).style.backgroundColor = '';
			});
			}
			el.classList.add('row-highlight-anchor');
			el.style.backgroundColor = 'rgba(59, 130, 246, 0.25)';
		} else {
			this.scrollToCallById(callId);
		}
		this.cdr.markForCheck();
	}

	/** Ключ строки для грида (keyExpr: 'id' может быть number) */
	private getRowKey(callId: string): string | number {
		const row = this.callsData.find(r => String(r.id) === String(callId));
		return row != null ? (row.id as string | number) : callId;
	}

	/** Программная прокрутка к строке по id. Использует индекс в текущем наборе грида (с учётом фильтра). */
	private scrollToCallById(callId: string | null): void {
		if (!callId || !this.dxInstance) return;
		const key = this.getRowKey(callId);
		// Индекс в отображаемом наборе (после фильтра/поиска) — иначе scrollToRow попадёт не в ту строку
		let idx = -1;
		if (typeof this.dxInstance.getRowIndexByKey === 'function') {
			idx = this.dxInstance.getRowIndexByKey(key);
		}
		if (idx < 0) {
			idx = this.callsData.findIndex(r => String(r.id) === String(callId));
		}
		if (idx < 0) return;
		this.dxInstance.option('focusedRowKey', key);
		// Снять подсветку с предыдущей строки (в т.ч. внутри shadow root грида)
		if (typeof document !== 'undefined') {
			const clear = (n: Element) => {
				n.classList.remove('row-highlight-anchor');
				(n as HTMLElement).style.backgroundColor = '';
			};
			document.querySelectorAll('.row-highlight-anchor').forEach(clear);
			const host = this.dxInstance?.element?.() ?? this.dxInstance?.element;
			if (host?.shadowRoot) {
				host.shadowRoot.querySelectorAll('.row-highlight-anchor').forEach(clear);
			}
		}
		// Прокрутка к строке: пробуем API грида, затем DOM (в т.ч. shadow root)
		requestAnimationFrame(() => {
			let done = false;
			if (typeof this.dxInstance.scrollToRow === 'function') {
				this.dxInstance.scrollToRow(idx);
				done = true;
			}
			if (!done) {
				const scrollable = this.dxInstance.getScrollable?.();
				if (scrollable && typeof scrollable.scrollTo === 'function') {
					scrollable.scrollTo({ top: Math.max(0, idx * 40) });
					done = true;
				}
			}
			if (!done && typeof this.dxInstance.scrollTo === 'function') {
				this.dxInstance.scrollTo(idx, null);
				done = true;
			}
			// Fallback: ищем строку по id, data-key или по индексу среди .dx-data-row / tbody tr
			if (!done && typeof document !== 'undefined') {
				const id = 'call-' + String(callId);
				let rowEl: HTMLElement | null = document.getElementById(id);
				const host = this.dxInstance.element?.() ?? this.dxInstance.element;
				const root = (host?.shadowRoot ?? host) as Element | undefined;
				if (!rowEl && root) {
					rowEl = root.querySelector?.('[id="' + id + '"]') as HTMLElement
						?? root.querySelector?.('[data-key="' + String(callId) + '"]') as HTMLElement
						?? root.querySelector?.('.dx-data-row:nth-child(' + (idx + 1) + ')') as HTMLElement;
				}
				if (!rowEl && root) {
					const rows = root.querySelectorAll?.('.dx-data-row, tbody tr[role="row"]');
					if (rows && rows[idx]) {
						rowEl = rows[idx] as HTMLElement;
					}
				}
				if (rowEl) {
					rowEl.classList.add('row-highlight-anchor');
					(rowEl as HTMLElement).style.backgroundColor = 'rgba(59, 130, 246, 0.25)';
					if (rowEl.scrollIntoView) {
						rowEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
					}
				}
			}
		});
		this.cdr.markForCheck();
	}

	/** Сброс фильтра и поиска в гриде (чтобы строка по якорю была видна) */
	private clearGridFilterAndSearch(): void {
		if (!this.dxInstance) return;
		if (typeof this.dxInstance.clearFilter === 'function') {
			this.dxInstance.clearFilter();
		}
		try {
			const sp = this.dxInstance.option?.('searchPanel');
			if (sp && typeof sp === 'object' && 'text' in sp) {
				this.dxInstance.option('searchPanel', { ...sp, text: '' });
			} else {
				this.dxInstance.option('searchPanel.text', '');
			}
		} catch {
			// ignore
		}
	}

	/** Извлечь id звонка из хеша URL (#call-123 или call-123) */
	private getCallIdFromHash(): string | null {
		if (typeof window === 'undefined') return null;
		const hash = window.location.hash?.slice(1) ?? this.route.snapshot.fragment ?? '';
		if (!hash.startsWith('call-')) return null;
		const id = hash.slice(5).trim();
		return id || null;
	}

	/** Обработка якоря из URL: сброс фильтра/поиска и прокрутка к строке. Вызывать с задержкой после загрузки данных/грида. */
	private applyHashAnchor(): void {
		const callId = this.getCallIdFromHash();
		if (!callId || !this.dxInstance || !this.callsData.length) return;
		const idx = this.callsData.findIndex(r => String(r.id) === String(callId));
		if (idx < 0) return; // звонка нет в загруженном периоде
		this.clearGridFilterAndSearch();
		setTimeout(() => this.scrollToCallById(callId), 120);
	}

	/** Запланировать несколько попыток применить якорь (грид может отрисоваться с задержкой) */
	private scheduleHashAnchorRetries(): void {
		if (!this.getCallIdFromHash()) return;
		[100, 350, 600, 1000].forEach(delay =>
			setTimeout(() => this.applyHashAnchor(), delay)
		);
	}

	/** Есть ли предыдущий звонок с записью */
	hasPreviousCall(): boolean {
		if (!this.currentPlayingId) return false;
		const withRecord = this.callsData.filter(r => r.linkRecord);
		const idx = withRecord.findIndex(r => String(r.id) === String(this.currentPlayingId));
		return idx > 0;
	}

	/** Есть ли следующий звонок с записью */
	hasNextCall(): boolean {
		if (!this.currentPlayingId) return false;
		const withRecord = this.callsData.filter(r => r.linkRecord);
		const idx = withRecord.findIndex(r => String(r.id) === String(this.currentPlayingId));
		return idx >= 0 && idx < withRecord.length - 1;
	}

	/** Переход к предыдущему звонку */
	navigateToPreviousCall = (): void => {
		if (!this.currentPlayingId) return;
		const withRecord = this.callsData.filter(r => r.linkRecord);
		const idx = withRecord.findIndex(r => String(r.id) === String(this.currentPlayingId));
		if (idx > 0) {
			this.onPlayClick(withRecord[idx - 1]);
		}
	};

	/** Переход к следующему звонку */
	navigateToNextCall = (): void => {
		if (!this.currentPlayingId) return;
		const withRecord = this.callsData.filter(r => r.linkRecord);
		const idx = withRecord.findIndex(r => String(r.id) === String(this.currentPlayingId));
		if (idx >= 0 && idx < withRecord.length - 1) {
			this.onPlayClick(withRecord[idx + 1]);
		}
	};

	ngOnInit(): void {
		this.loadCalls();
		this.fragmentSub = this.route.fragment
			.pipe(filter((f): f is string => !!f?.startsWith('call-')))
			.subscribe(() => this.scheduleHashAnchorRetries());
	}

	ngOnDestroy(): void {
		this.fragmentSub?.unsubscribe();
		if (this.repaintGridTimer != null) clearTimeout(this.repaintGridTimer);
	}

	onPeriodChange(period: [Date, Date] | null): void {
		this.currentPeriod = period ?? getTodayPeriod();
		this.loadCalls();
	}

	refreshCalls = (period: [Date, Date] | null): void => {
		this.currentPeriod = period ?? this.currentPeriod;
		this.loadCalls();
	};

	loadCalls(): void {
		this.loading = true;
		this.cdr.markForCheck();

		const [from, to] = this.currentPeriod;
		// Явно передаём даты в ISO для корректного парсинга DateTime на бэкенде
		const filter: { period?: [string, string]; limit?: number } = {
			period: [from.toISOString(), to.toISOString()],
			limit: 500,
		};
		this.apollo
			.query<GetCallsQueryResult>({
				query: GET_CALLS,
				variables: {
					filter,
				},
				fetchPolicy: 'network-only',
			})
			.subscribe({
				next: result => {
					const calls = result.data?.calls ?? [];
					this.callsData = calls.map(c => mapCallToRow(c, path => this.getAudioUrl(path)));
					this.callsData$.next(this.callsData);
					this.loading = false;
					this.cdr.markForCheck();
					this.scheduleHashAnchorRetries();
				},
				error: () => {
					this.callsData = [];
					this.callsData$.next([]);
					this.loading = false;
					this.cdr.markForCheck();
				},
			});
	}

	onDgInstance(event: CustomEvent): void {
		const dx = (event as Any).detail?.component as Any;
		if (!dx) return;
		this.dxInstance = dx;

		setTimeout(() => {
			dx.option({
				columns: this.columns,
				dataSource: this.callsData$.value,
				keyExpr: 'id',
				showColumnHeaders: true,
				filterRow: { visible: true },
				searchPanel: { visible: true, placeholder: 'Поиск...' },
				headerFilter: { visible: true },
				focusedRow: { visible: true },
				onRowPrepared: (e: Any) => {
					// id на строке для якоря #call-123 и подсветка строки из URL
					if (e.rowType !== 'data' || e.key == null) return;
					const el = e.rowElement?.get?.(0) ?? e.rowElement;
					if (!el) return;
					if (typeof el.setAttribute === 'function') {
						el.setAttribute('id', 'call-' + e.key);
					} else if ('id' in el) {
						(el as HTMLElement).id = 'call-' + e.key;
					}
					const fromHash = this.getCallIdFromHash();
					if (fromHash && String(e.key) === String(fromHash)) {
						el.classList?.add('row-highlight-anchor');
						if (el.style) (el as HTMLElement).style.backgroundColor = 'rgba(59, 130, 246, 0.25)';
					}
				},
				onCellPrepared: (cell: Any) => {
					if (cell.rowType === 'data' && cell.column?.cellTpl) {
						const container = cell.cellElement;
						container.innerHTML = '';
						const viewRef = cell.column.cellTpl.createEmbeddedView({
							$implicit: cell.data,
							isRowPlaying: (r: CallRow) => this.isRowPlaying(r),
						});
						this.appRef.attachView(viewRef);
						viewRef.rootNodes.forEach((node: Any) => container.appendChild(node));
					}
				},
			});
			this.callsData$.subscribe(data => dx.option('dataSource', data));
			this.scheduleHashAnchorRetries();
		}, 0);
	}
}
