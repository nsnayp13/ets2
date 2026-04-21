import {
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	inject,
	input,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { Apollo } from 'apollo-angular';
import { forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { Popover } from 'primeng/popover';
import {
	Promotion,
	PromotionType,
	PrizeGroup,
	PrizePlace,
	PromotionTableColumnConfig,
	extractPromotionProductIds,
	type PromotionClientLinkItem,
} from './promotion.types';
import {
	GET_PROMOTION_PRODUCTS_BY_IDS,
	type GetPromotionProductsByIdsResult,
} from './promotion-detail.graphql';

const COMPANY_FORM_URL = 'https://etsgroup.ru/companyForm?fullScreen=true&companyId=';

const PROMOTION_PRODUCT_IDS_CHUNK = 200;

export interface PromotionProductTableRow {
	productId: number;
	brandName: string;
	oem: string;
	name: string;
	notFound?: boolean;
}

@Component({
	selector: 'ets-promotion-detail',
	standalone: true,
	imports: [CommonModule, Popover],
	templateUrl: './promotion-detail.component.html',
	styleUrls: ['./promotion-detail.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PromotionDetailComponent {
	private readonly sanitizer = inject(DomSanitizer);
	private readonly apollo = inject(Apollo);

	@ViewChild('clientListPopover', { static: false }) clientListPopover?: Popover;

	readonly promotion = input<Promotion | null>(null);
	/** Текущий список клиентов для popover (при клике на иконку в колонке clientLinks) */
	readonly popoverClientList = signal<PromotionClientLinkItem[]>([]);

	/** Данные таблицы с бэка (например summary). Если заданы — используются вместо promotion.tableData */
	readonly tableDataInput = input<Record<string, unknown>[] | null>(null);

	/** Акция завершена (dateTo в прошлом) */
	readonly isFinished = computed(() => {
		const p = this.promotion();
		if (!p) return false;
		const d = typeof p.dateTo === 'string' ? new Date(p.dateTo) : p.dateTo;
		return d instanceof Date && !isNaN(d.getTime()) && d < new Date();
	});

	readonly hasPrizes = computed(() => {
		const p = this.promotion();
		return p?.type === 'single_prizes' || p?.type === 'group_prizes';
	});

	readonly singlePlaces = computed((): PrizePlace[] => {
		const p = this.promotion();
		return p?.type === 'single_prizes' && p.places ? p.places : [];
	});

	readonly prizeGroups = computed((): PrizeGroup[] => {
		const p = this.promotion();
		return p?.type === 'group_prizes' && p.groups ? p.groups : [];
	});

	readonly tableColumns = computed((): PromotionTableColumnConfig[] => {
		const p = this.promotion();
		const cols = p?.settings?.tableColumns;
		return Array.isArray(cols) ? cols.filter(c => c.visible !== false) : [];
	});

	readonly tableData = computed((): Record<string, unknown>[] => {
		const fromInput = this.tableDataInput();
		if (Array.isArray(fromInput)) return fromInput;
		const p = this.promotion();
		return Array.isArray(p?.tableData) ? p.tableData : [];
	});

	/** Итоги по числовым колонкам (кроме percent — там сумма % не нужна) */
	readonly tableTotals = computed((): Record<string, number> => {
		const cols = this.tableColumns();
		const data = this.tableData();
		const result: Record<string, number> = {};
		for (const col of cols) {
			if (col.type === 'number' && col.field !== 'percent') {
				let sum = 0;
				for (const row of data) {
					const v = row[col.field];
					if (typeof v === 'number' && Number.isFinite(v)) sum += v;
					else if (typeof v === 'string') {
						const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.'));
						if (!isNaN(n)) sum += n;
					}
				}
				result[col.field] = sum;
			}
		}
		return result;
	});

	/** Показывать ли строку итогов */
	readonly showTableTotals = computed(() => {
		const data = this.tableData();
		const totals = this.tableTotals();
		return data.length > 0 && Object.keys(totals).length > 0;
	});

	readonly promotionProductIds = computed(() => extractPromotionProductIds(this.promotion()));
	readonly promotionProducts = signal<PromotionProductTableRow[]>([]);
	readonly promotionProductsLoading = signal(false);

	constructor() {
		effect(onCleanup => {
			const ids = this.promotionProductIds();
			if (!ids.length) {
				this.promotionProducts.set([]);
				this.promotionProductsLoading.set(false);
				return;
			}
			this.promotionProductsLoading.set(true);
			const chunks: number[][] = [];
			for (let i = 0; i < ids.length; i += PROMOTION_PRODUCT_IDS_CHUNK) {
				chunks.push(ids.slice(i, i + PROMOTION_PRODUCT_IDS_CHUNK));
			}
			const sub = forkJoin(
				chunks.map(chunk =>
					this.apollo
						.query<GetPromotionProductsByIdsResult>({
							query: GET_PROMOTION_PRODUCTS_BY_IDS,
							variables: { filter: { ids: chunk } },
							fetchPolicy: 'cache-first',
						})
						.pipe(map(r => r.data?.products ?? [])),
				),
			).subscribe({
				next: arrays => {
					const byId = new Map<number, PromotionProductTableRow>();
					for (const arr of arrays) {
						for (const prod of arr) {
							const id = Number(prod.id);
							if (!Number.isFinite(id)) continue;
							byId.set(id, {
								productId: id,
								brandName: prod.brand?.name?.trim() ? prod.brand.name : '—',
								oem: prod.oem?.trim() ? prod.oem : '—',
								name: (prod.name ?? '').trim() ? String(prod.name).trim() : '—',
							});
						}
					}
					const rows: PromotionProductTableRow[] = ids.map(id => {
						const row = byId.get(id);
						if (row) return row;
						return {
							productId: id,
							brandName: '—',
							oem: '—',
							name: '—',
							notFound: true,
						};
					});
					this.promotionProducts.set(rows);
					this.promotionProductsLoading.set(false);
				},
				error: () => {
					this.promotionProducts.set([]);
					this.promotionProductsLoading.set(false);
				},
			});
			onCleanup(() => sub.unsubscribe());
		});
	}

	/** Победители: для каждого призового места — кто выиграл (из tableData, если акция завершена) */
	readonly winners = computed((): Array<{ place: PrizePlace; winnerName?: string; winnerSum?: number }> => {
		const places = this.singlePlaces();
		const data = this.tableData();
		const finished = this.isFinished();
		if (!finished || places.length === 0 || data.length === 0) {
			return places.map(place => ({ place }));
		}
		// Для акций с порогом (mapper может выставить passedThreshold) в призовые места
		// попадают только прошедшие порог участники.
		const hasThresholdFlag = data.some(row => typeof row['passedThreshold'] === 'boolean');
		const sourceRows = hasThresholdFlag
			? data.filter(row => row['passedThreshold'] === true)
			: data;
		return places.map((place, i) => {
			const row = sourceRows[i];
			if (!row) return { place };
			const name = (row['authorName'] ?? row['responsibleName'] ?? row['clientName'] ?? row['user'] ?? '') as string;
			const sum = typeof row['sum'] === 'number' ? row['sum'] : undefined;
			return { place, winnerName: name || undefined, winnerSum: sum };
		});
	});

	getPlaceLabel(place: PrizePlace): string {
		if (place.label) return place.label;
		const n = place.place;
		if (n === 1) return '1 место';
		if (n >= 2 && n <= 4) return `${n} место`;
		return `${n} мест`;
	}

	typeLabel(type: PromotionType): string {
		switch (type) {
			case 'no_prizes':
				return 'Все зарабатывают';
			case 'single_prizes':
				return 'Призовые места';
			case 'group_prizes':
				return 'Группы призов';
			default:
				return type;
		}
	}

	typeSeverity(type: PromotionType): 'secondary' | 'info' | 'success' {
		switch (type) {
			case 'no_prizes':
				return 'secondary';
			case 'single_prizes':
				return 'info';
			case 'group_prizes':
				return 'success';
			default:
				return 'secondary';
		}
	}

	formatDate(value: Date | string): string {
		if (!value) return '';
		const d = typeof value === 'string' ? new Date(value) : value;
		return d instanceof Date && !isNaN(d.getTime()) ? d.toLocaleDateString() : String(value);
	}

	/** Строка clientLinks: нужен companyId (старые мапперы) или clientId (счёт по клиенту). */
	private isPromotionClientLinkItem(x: unknown): x is PromotionClientLinkItem {
		if (x == null || typeof x !== 'object') return false;
		const o = x as PromotionClientLinkItem;
		return (
			typeof o.companyName === 'string' &&
			(typeof o.companyId === 'number' || typeof o.clientId === 'number')
		);
	}

	/** Список клиентов для колонки clientLinks (типизированный). */
	getClientList(row: Record<string, unknown>, field: string): PromotionClientLinkItem[] {
		const raw = row[field];
		if (!Array.isArray(raw)) return [];
		return raw.filter((x): x is PromotionClientLinkItem => this.isPromotionClientLinkItem(x));
	}

	openClientListPopover(event: Event, list: unknown): void {
		const items = Array.isArray(list)
			? (list as PromotionClientLinkItem[]).filter((x): x is PromotionClientLinkItem =>
					this.isPromotionClientLinkItem(x),
				)
			: [];
		const sorted = [...items].sort((a, b) => {
			const na = a.sum != null && Number.isFinite(Number(a.sum)) ? Number(a.sum) : null;
			const nb = b.sum != null && Number.isFinite(Number(b.sum)) ? Number(b.sum) : null;
			if (na == null && nb == null) {
				return (a.companyName ?? '').localeCompare(b.companyName ?? '', 'ru');
			}
			if (na == null) return 1;
			if (nb == null) return -1;
			return nb - na;
		});
		this.popoverClientList.set(sorted);
		const target = (event?.currentTarget as HTMLElement) ?? undefined;
		if (this.clientListPopover && target) {
			this.clientListPopover.target = target;
			this.clientListPopover.toggle(event);
		}
	}

	clientLinkUrl(companyId: number): string {
		return `${COMPANY_FORM_URL}${companyId}`;
	}

	/** Ссылка на карточку компании; без companyId — только текст в списке. */
	clientCompanyHref(item: PromotionClientLinkItem): string | null {
		const id = item.companyId;
		return typeof id === 'number' && Number.isFinite(id) ? this.clientLinkUrl(id) : null;
	}

	formatCellValue(row: Record<string, unknown>, col: PromotionTableColumnConfig): string | number | boolean | null {
		if (col.type === 'clientLinks') return '';
		const val = row[col.field];
		if (val === null || val === undefined) return '';
		if (col.type === 'date' || col.type === 'datetime') {
			const d = typeof val === 'string' ? new Date(val) : val as Date;
			return d instanceof Date && !isNaN(d.getTime())
				? col.type === 'date'
					? d.toLocaleDateString()
					: d.toLocaleString()
				: String(val);
		}
		if (col.type === 'number') {
			const n = Number(val);
			return Number.isFinite(n) ? n.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) : '';
		}
		if (col.type === 'boolean') return val ? 'Да' : 'Нет';
		return String(val);
	}

	formatSum(value: number): string {
		return Number.isFinite(value)
			? value.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
			: '';
	}

	/** Помечает HTML-описание как безопасное для innerHTML */
	safeDescription(html: string | undefined): SafeHtml {
		if (!html) return this.sanitizer.bypassSecurityTrustHtml('');
		return this.sanitizer.bypassSecurityTrustHtml(html);
	}
}
