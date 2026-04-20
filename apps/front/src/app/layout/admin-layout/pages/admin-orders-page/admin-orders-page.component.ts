import {
	ChangeDetectionStrategy,
	Component,
	computed,
	DestroyRef,
	inject,
	signal,
	HostListener,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Apollo } from 'apollo-angular';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, of, catchError, map, take } from 'rxjs';
import type {
	AccountSearch,
	AdminOrderCreateFromLinesInput,
	ItemOutput,
	OfferCalculated,
	OrderFilterInput,
	OrderOutput,
	ProductSearch,
	UserOutput,
} from '@common/back-gql/graphql';
import { GET_ACCOUNT_SEARCH } from '../../../site-layout/graphql';
import {
	ADMIN_ORDER_CREATE_FROM_LINES,
	ADMIN_ORDER_DETAIL,
	ADMIN_ORDERS_LIST,
	ADMIN_PRODUCT_OFFER_FOR_ORDER,
	ADMIN_PRODUCT_SEARCH,
	getLocalCalendarDayBoundsIso,
} from './admin-orders-page.query';

type OrdersListRow = Pick<
	OrderOutput,
	'id' | 'uuid' | 'dateCreate' | 'sum' | 'itemsCount' | 'clientCompanyName'
> & {
	clientResponsible?: UserOutput | null;
};

type OrderDetailPayload = Pick<
	OrderOutput,
	| 'id'
	| 'uuid'
	| 'dateCreate'
	| 'comment'
	| 'sum'
	| 'accountId'
	| 'clientCompanyName'
> & {
	account?: { id: number; email?: string | null } | null;
	clientResponsible?: UserOutput | null;
	items: Array<
		Pick<ItemOutput, 'id' | 'qty' | 'price' | 'offerId' | 'hitId'> & {
			offer?: {
				id: string;
				name?: string | null;
				multQtySale?: number | null;
				priceList?: {
					id: number;
					name: string;
					deliveryDays?: number | null;
					updateDays?: number | null;
				} | null;
				product?: {
					id: unknown;
					oem: string;
					name?: string | null;
					brand?: { code: string } | null;
				} | null;
			} | null;
		}
	>;
};

/** Строка черновика копии — только UI-состояние редактора. */
interface DraftLine {
	uid: string;
	included: boolean;
	qty: number;
	price: number;
	offerId: number | null;
	productId: number | null;
	hitId: number | null;
	caption: string;
	offers: OfferCalculated[];
	offersLoading: boolean;
	offersError: string | null;
	productQuery: string;
	productBrandFilter: string;
	productHits: ProductSearch[];
	productSearchLoading: boolean;
}

function toDateInputValue(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

function parseDateInput(s: string): Date | null {
	if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) {
		return null;
	}
	const [y, m, d] = s.split('-').map(Number);
	const dt = new Date(y, m - 1, d);
	return Number.isNaN(dt.getTime()) ? null : dt;
}

function endOfLocalDay(d: Date): Date {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);
}

function startOfLocalDay(d: Date): Date {
	return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function formatMoney(n: number | null | undefined): string {
	if (n == null || Number.isNaN(n)) {
		return '—';
	}
	return n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Сроки прайслиста: поставка и обновление, дн. */
function formatPricelistLeadDays(pl: {
	deliveryDays?: number | null;
	updateDays?: number | null;
} | null | undefined): string {
	if (!pl) {
		return '—';
	}
	const d = pl.deliveryDays;
	const u = pl.updateDays;
	if (d == null && u == null) {
		return '—';
	}
	const parts: string[] = [];
	if (d != null) {
		parts.push(`пост. ${d}`);
	}
	if (u != null) {
		parts.push(`обн. ${u}`);
	}
	return parts.join(' · ');
}

function userShortName(u: UserOutput | null | undefined): string {
	if (!u) {
		return '—';
	}
	if (u.fullName?.trim()) {
		return u.fullName.trim();
	}
	const parts = [u.lastName, u.name, u.secondName].filter(Boolean).join(' ');
	return parts.trim() || '—';
}

function parseOfferId(offerId: string | null | undefined): number | null {
	if (offerId == null || offerId === '') {
		return null;
	}
	const n = Number(offerId);
	return Number.isFinite(n) ? Math.trunc(n) : null;
}

function randomUid(): string {
	return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

@Component({
	selector: 'ets-admin-orders-page',
	standalone: true,
	imports: [CommonModule, FormsModule],
	templateUrl: './admin-orders-page.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminOrdersPageComponent {
	readonly formatPricelistLeadDays = formatPricelistLeadDays;

	private readonly apollo = inject(Apollo);
	private readonly destroyRef = inject(DestroyRef);
	private readonly clientSearchSubject = new Subject<string>();
	private readonly productSearchSubject = new Subject<{ uid: string; query: string; brand: string }>();

	readonly orders = signal<OrdersListRow[]>([]);
	readonly listLoading = signal(false);
	readonly listError = signal<string | null>(null);

	readonly dateFromStr = signal(toDateInputValue(new Date()));
	readonly dateToStr = signal(toDateInputValue(new Date()));

	readonly detailOpen = signal(false);
	readonly detailLoading = signal(false);
	readonly detailError = signal<string | null>(null);
	readonly detailOrder = signal<OrderDetailPayload | null>(null);
	readonly selectedOrderId = signal<number | null>(null);

	readonly copyOpen = signal(false);
	readonly copySaving = signal(false);
	readonly copyError = signal<string | null>(null);
	readonly copyComment = signal('');
	readonly copyAccountId = signal<number | null>(null);
	readonly copyAccountLabel = signal('');
	readonly copyLines = signal<DraftLine[]>([]);
	readonly markupPct = signal<number>(0);

	readonly accountQuery = signal('');
	readonly accountResults = signal<AccountSearch[]>([]);
	readonly accountSearchLoading = signal(false);

	private lastClientSearch = '';
	readonly clientSearchModel = signal('');

	readonly saveDisabled = computed(() => {
		const acc = this.copyAccountId();
		const lines = this.copyLines().filter(l => l.included && l.offerId != null && l.qty > 0);
		return acc == null || lines.length === 0 || this.copySaving();
	});

	constructor() {
		const today = new Date();
		this.dateFromStr.set(toDateInputValue(today));
		this.dateToStr.set(toDateInputValue(today));
		void getLocalCalendarDayBoundsIso();

		this.clientSearchSubject
			.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
			.subscribe(q => {
				this.lastClientSearch = q.trim();
				this.fetchOrders();
			});

		this.productSearchSubject
			.pipe(
				debounceTime(300),
				distinctUntilChanged(
					(a, b) => a.uid === b.uid && a.query === b.query && a.brand === b.brand,
				),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(({ uid, query, brand }) => this.runProductSearchForLine(uid, query, brand));

		this.fetchOrders();
	}

	@HostListener('document:keydown.escape')
	onEscape(): void {
		if (this.copyOpen()) {
			this.closeCopy();
		} else if (this.detailOpen()) {
			this.closeDetail();
		}
	}

	onPeriodChange(): void {
		this.fetchOrders();
	}

	onClientSearchNgModel(value: string): void {
		this.clientSearchModel.set(value ?? '');
		this.clientSearchSubject.next(value ?? '');
	}

	private buildFilter(): OrderFilterInput {
		const fromD = parseDateInput(this.dateFromStr()) ?? new Date();
		const toD = parseDateInput(this.dateToStr()) ?? new Date();
		return {
			dateFrom: startOfLocalDay(fromD).toISOString(),
			dateTo: endOfLocalDay(toD).toISOString(),
			clientSearch: this.lastClientSearch.trim() || undefined,
		};
	}

	fetchOrders(): void {
		this.listLoading.set(true);
		this.listError.set(null);
		this.apollo
			.query<{ orders: OrdersListRow[] }>({
				query: ADMIN_ORDERS_LIST,
				variables: { filter: this.buildFilter() },
				fetchPolicy: 'network-only',
			})
			.pipe(
				take(1),
				map(r => {
					if (r.error) {
						throw r.error;
					}
					return r.data?.orders ?? [];
				}),
				catchError(err => {
					this.listError.set(err?.message ?? 'Ошибка загрузки списка заказов');
					return of([] as OrdersListRow[]);
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(rows => {
				this.orders.set(rows);
				this.listLoading.set(false);
			});
	}

	openDetail(orderId: number): void {
		this.selectedOrderId.set(orderId);
		this.detailOpen.set(true);
		this.detailLoading.set(true);
		this.detailError.set(null);
		this.detailOrder.set(null);
		this.apollo
			.query<{ order: OrderDetailPayload | null }>({
				query: ADMIN_ORDER_DETAIL,
				variables: { id: orderId },
				fetchPolicy: 'network-only',
			})
			.pipe(
				take(1),
				map(r => r.data?.order ?? null),
				catchError(err => {
					this.detailError.set(err?.message ?? 'Не удалось загрузить заказ');
					return of(null);
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(o => {
				this.detailOrder.set(o);
				this.detailLoading.set(false);
			});
	}

	closeDetail(): void {
		this.detailOpen.set(false);
		this.selectedOrderId.set(null);
		this.detailOrder.set(null);
	}

	openCopyFromDetail(): void {
		const o = this.detailOrder();
		if (!o) {
			return;
		}
		this.copyOpen.set(true);
		this.copyError.set(null);
		this.copyComment.set(o.comment ?? '');
		this.copyAccountId.set(o.accountId);
		this.copyAccountLabel.set(o.clientCompanyName?.trim() || o.account?.email || `Аккаунт #${o.accountId}`);
		this.markupPct.set(0);
		const lines: DraftLine[] = (o.items ?? []).map(it => this.itemToDraftLine(it));
		this.copyLines.set(lines);
		for (const line of lines) {
			if (line.productId != null) {
				this.loadOffersForLine(line.uid);
			}
		}
	}

	private itemToDraftLine(it: OrderDetailPayload['items'][number]): DraftLine {
		const offer = it.offer;
		const oid = it.offerId != null ? Number(it.offerId) : parseOfferId(offer?.id);
		const pid = offer?.product?.id != null ? Number(offer.product.id) : null;
		const hitId = it.hitId != null ? Number(it.hitId) : null;
		const capParts = [
			offer?.product?.brand?.code,
			offer?.product?.oem,
			offer?.name ?? offer?.product?.name,
		].filter(Boolean);
		return {
			uid: randomUid(),
			included: true,
			qty: Math.max(0, Number(it.qty) || 0),
			price: Number(it.price) || 0,
			offerId: Number.isFinite(oid as number) ? (oid as number) : null,
			productId: Number.isFinite(pid as number) ? (pid as number) : null,
			hitId: Number.isFinite(hitId as number) ? (hitId as number) : null,
			caption: capParts.join(' · ') || `Позиция ${it.id}`,
			offers: [],
			offersLoading: false,
			offersError: null,
			productQuery: offer?.product?.oem ?? '',
			productBrandFilter: offer?.product?.brand?.code ?? '',
			productHits: [],
			productSearchLoading: false,
		};
	}

	closeCopy(): void {
		this.copyOpen.set(false);
		this.copyLines.set([]);
		this.copyError.set(null);
		this.accountResults.set([]);
		this.accountQuery.set('');
	}

	applyMarkupToIncluded(): void {
		const pct = Number(this.markupPct());
		if (!Number.isFinite(pct)) {
			return;
		}
		const mult = 1 + pct / 100;
		this.copyLines.update(lines =>
			lines.map(l =>
				l.included
					? {
							...l,
							price: Math.round(l.price * mult * 100) / 100,
						}
					: l,
			),
		);
	}

	addEmptyLine(): void {
		const line: DraftLine = {
			uid: randomUid(),
			included: true,
			qty: 1,
			price: 0,
			offerId: null,
			productId: null,
			hitId: null,
			caption: 'Новая позиция',
			offers: [],
			offersLoading: false,
			offersError: null,
			productQuery: '',
			productBrandFilter: '',
			productHits: [],
			productSearchLoading: false,
		};
		this.copyLines.update(ls => [...ls, line]);
	}

	removeLine(uid: string): void {
		this.copyLines.update(ls => ls.filter(l => l.uid !== uid));
	}

	updateLine(uid: string, patch: Partial<DraftLine>): void {
		this.copyLines.update(ls => ls.map(l => (l.uid === uid ? { ...l, ...patch } : l)));
	}

	scheduleProductSearch(uid: string, query: string, brand: string): void {
		this.productSearchSubject.next({ uid, query, brand });
	}

	private runProductSearchForLine(uid: string, query: string, brand: string): void {
		const q = query.trim();
		if (q.length < 2) {
			this.updateLine(uid, { productHits: [], productSearchLoading: false });
			return;
		}
		this.updateLine(uid, { productSearchLoading: true });
		this.apollo
			.query<{ productSearch: ProductSearch[] }>({
				query: ADMIN_PRODUCT_SEARCH,
				variables: { query: q, brand: brand.trim() || null },
				fetchPolicy: 'network-only',
			})
			.pipe(
				take(1),
				map(r => r.data?.productSearch ?? []),
				catchError(() => of([] as ProductSearch[])),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(hits => {
				this.updateLine(uid, { productHits: hits, productSearchLoading: false });
			});
	}

	selectProductHit(uid: string, hit: ProductSearch): void {
		const productId = Number(hit.id);
		const hitId = Number(hit.hitId);
		this.updateLine(uid, {
			productId,
			hitId: Number.isFinite(hitId) ? hitId : null,
			productHits: [],
			offerId: null,
			offers: [],
			caption: [hit.brand, hit.oem, hit.name].filter(Boolean).join(' · ') || `Товар ${productId}`,
		});
		this.loadOffersForLine(uid);
	}

	loadOffersForLine(uid: string): void {
		const line = this.copyLines().find(l => l.uid === uid);
		if (line?.productId == null) {
			return;
		}
		this.updateLine(uid, { offersLoading: true, offersError: null });
		this.apollo
			.query<{ productOffer: { offers: OfferCalculated[] } }>({
				query: ADMIN_PRODUCT_OFFER_FOR_ORDER,
				variables: {
					productId: line.productId,
					hitId: line.hitId ?? undefined,
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				take(1),
				map(r => r.data?.productOffer?.offers ?? []),
				catchError(err => {
					this.updateLine(uid, {
						offersLoading: false,
						offersError: err?.message ?? 'Ошибка загрузки предложений',
					});
					return of([] as OfferCalculated[]);
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(offers => {
				this.updateLine(uid, {
					offers,
					offersLoading: false,
					offersError: null,
				});
				const cur = this.copyLines().find(l => l.uid === uid);
				if (cur?.offerId != null) {
					const still = offers.some(o => Math.trunc(o.id) === cur.offerId);
					if (!still && offers.length > 0) {
						const first = offers[0];
						this.updateLine(uid, {
							offerId: Math.trunc(first.id),
							price: first.prices?.price ?? cur.price,
						});
					}
				} else if (offers.length > 0) {
					const first = offers[0];
					this.updateLine(uid, {
						offerId: Math.trunc(first.id),
						price: first.prices?.price ?? 0,
					});
				}
			});
	}

	onOfferSelected(uid: string, offerIdStr: string): void {
		const offerId = Number(offerIdStr);
		const line = this.copyLines().find(l => l.uid === uid);
		const off = line?.offers.find(o => Math.trunc(o.id) === offerId);
		this.updateLine(uid, {
			offerId: Number.isFinite(offerId) ? offerId : null,
			price: off?.prices?.price ?? line?.price ?? 0,
		});
	}

	searchAccounts(): void {
		const q = this.accountQuery().trim();
		if (q.length < 2) {
			this.accountResults.set([]);
			return;
		}
		this.accountSearchLoading.set(true);
		this.apollo
			.query<{ accountSearch: AccountSearch[] }>({
				query: GET_ACCOUNT_SEARCH,
				variables: { query: q },
				fetchPolicy: 'network-only',
			})
			.pipe(
				take(1),
				map(r => r.data?.accountSearch ?? []),
				catchError(() => of([] as AccountSearch[])),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(list => {
				this.accountResults.set(list);
				this.accountSearchLoading.set(false);
			});
	}

	selectAccount(acc: AccountSearch): void {
		this.copyAccountId.set(acc.id);
		this.copyAccountLabel.set(
			acc.clientName?.trim() ? `${acc.email} (${acc.clientName})` : acc.email,
		);
		this.accountResults.set([]);
		this.accountQuery.set('');
	}

	saveCopy(): void {
		const accountId = this.copyAccountId();
		if (accountId == null) {
			return;
		}
		const lines = this
			.copyLines()
			.filter(l => l.included && l.offerId != null && l.qty > 0)
			.map(l => ({
				offerId: l.offerId as number,
				qty: l.qty,
				price: l.price,
			}));
		if (lines.length === 0) {
			return;
		}
		const input: AdminOrderCreateFromLinesInput = {
			accountId,
			comment: this.copyComment().trim() || undefined,
			lines,
		};
		this.copySaving.set(true);
		this.copyError.set(null);
		this.apollo
			.mutate<{ adminOrderCreateFromLines: { id: number } }>({
				mutation: ADMIN_ORDER_CREATE_FROM_LINES,
				variables: { input },
				refetchQueries: [{ query: ADMIN_ORDERS_LIST, variables: { filter: this.buildFilter() } }],
				awaitRefetchQueries: true,
			})
			.pipe(
				take(1),
				map(r => r.data?.adminOrderCreateFromLines),
				catchError(err => {
					this.copyError.set(err?.message ?? 'Ошибка сохранения заказа');
					return of(null);
				}),
				takeUntilDestroyed(this.destroyRef),
			)
			.subscribe(res => {
				this.copySaving.set(false);
				if (res) {
					this.closeCopy();
					this.closeDetail();
					this.fetchOrders();
				}
			});
	}

	formatMoney = formatMoney;
	userShortName = userShortName;

	trackByOrderId = (_: number, row: OrdersListRow) => row.id;
	trackByUid = (_: number, row: DraftLine) => row.uid;

	offerOptionValue(off: OfferCalculated): string {
		return String(Math.trunc(off.id));
	}

	offerIdToSelectValue(offerId: number | null): string {
		return offerId != null ? String(offerId) : '';
	}
}
