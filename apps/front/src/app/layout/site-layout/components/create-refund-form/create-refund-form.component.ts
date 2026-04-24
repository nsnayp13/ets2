import {
	Component,
	computed,
	effect,
	inject,
	signal,
	ChangeDetectionStrategy,
	DestroyRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import {
	GET_CONTRACTORS_ACCOUNT_CTX,
	FIND_UPDS,
	FIND_UPD_DOCUMENT_BY_ONEC_ID,
	CREATE_REFUND_REQUEST,
} from '../../graphql';
import { AccountStore } from '../../stores';
import { RefundRequestQualitySubtype } from '@common/back-gql/graphql';
import type {
	RefundRequestFindUpdsOutput,
	Scalars,
	RefundRequestUpdDocumentOutput,
	RefundRequestUpdContactOutput,
	RefundRequestUpdProductItemOutput,
} from '@common/back-gql/graphql';
import { MOCK_REFUND_CONTRACTOR, MOCK_REFUND_FIND_UPDS } from './create-refund-form.mock-data';

/**
 * `true` — подставляются моковые контрагент, УПД и контакты (без запроса findUpds).
 * Меняйте вручную только для локальной отладки.
 */
const USE_REFUND_FORM_MOCK_DATA = false;

export interface ContractorOption {
	id?: number | null;
	title?: string | null;
	code1c?: string | null;
	fullName?: string | null;
	inn?: string | null;
	kpp?: string | null;
}

/** Данные findUpds (типы из кодогена). */
export type FindUpdsData = RefundRequestFindUpdsOutput;
type RefundRequestId = Scalars['RefundRequestId']['output'];

/** Payload формы, который сохраняется в createRefundRequest как черновик заявки. */
export interface GenerateRefundDocumentPayload {
	contractor: { title?: string | null; fullName?: string | null; code1c?: string | null };
	contact: {
		fullName?: string | null;
		position?: string | null;
		fullNameRp?: string | null;
		positionRp?: string | null;
	};
	document: { documentNumber: string; documentDate: string; realizationId?: number };
	reasonId: number;
	qualitySubtype?: RefundRequestQualitySubtype;
	brandId?: number | null;
	products: Array<{
		article?: string | null;
		nomenclatureCode?: string | null;
		productId?: number | null;
		brandId?: number | null;
		name?: string | null;
		qtyPurchased: number;
		qtyReturn: number;
		price?: number | null;
		gtd?: string | null;
	}>;
}

@Component({
	selector: 'ets-create-refund-form',
	standalone: true,
	imports: [CommonModule, FormsModule, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './create-refund-form.component.html',
})
export class CreateRefundFormComponent {
	private readonly apollo = inject(Apollo);
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);
	private readonly accountStore = inject(AccountStore);
	private readonly fb = inject(FormBuilder);
	private lastLoadedAccountId: number | null = null;

	/** Экспоним флаг в шаблон (баннер «режим мока»). */
	readonly useRefundFormMockData = USE_REFUND_FORM_MOCK_DATA;

	/** Реактивная форма заявки (данные для createRefundRequest). */
	readonly refundForm: FormGroup = this.fb.group({
		contractor: this.fb.group({ title: [null], code1c: [null] }),
		contact: this.fb.group({
			fullName: [null],
			fullNameRp: [null],
			position: [null],
			positionRp: [null],
		}),
		document: this.fb.group({
			documentNumber: [null],
			documentDate: [null],
			realizationId: [null],
		}),
		reasonId: [null],
		qualitySubtype: [null],
		brandId: [null as number | null],
		products: this.fb.array([]),
	});

	readonly contractors = signal<ContractorOption[]>([]);
	readonly contractorsLoading = signal(true);
	readonly selectedContractor = signal<ContractorOption | null>(null);

	readonly updsData = signal<FindUpdsData | null>(null);
	readonly updsLoading = signal(false);
	readonly updsError = signal<string | null>(null);

	readonly selectedContact = signal<unknown>(null);
	readonly selectedDocumentOption = signal<RefundRequestUpdDocumentOutput | null>(null);
	readonly selectedDocumentDetails = signal<RefundRequestUpdDocumentOutput | null>(null);
	readonly selectedDocumentLoading = signal(false);
	readonly selectedDocumentError = signal<string | null>(null);
	readonly selectedReason = signal<string | null>(null);
	readonly selectedQualitySubtype = signal<RefundRequestQualitySubtype | null>(null);
	readonly selectedBrandId = signal<number | null>(null);
	readonly qualitySubtypeOptions: Array<{ value: RefundRequestQualitySubtype; label: string }> = [
		{
			value: RefundRequestQualitySubtype.BeforeInstallation,
			label: 'Качество до установки',
		},
		{
			value: RefundRequestQualitySubtype.AfterInstallation,
			label: 'Качество после установки',
		},
	];

	/** По индексу в productsForTable — количество к возврату */
	readonly productQuantities = signal<Record<number, number>>({});
	/** Индекс строки, по которой только что ограничили количество (показать сообщение) */
	readonly lastClampedProductIndex = signal<number | null>(null);

	readonly updsList = computed(() => {
		const data = this.updsData();
		const list = data?.updDocuments;
		return Array.isArray(list) ? list : [];
	});

	readonly contactsList = computed(() => {
		const data = this.updsData();
		const list = data?.contacts?.list;
		return Array.isArray(list) ? list : [];
	});

	readonly selectedDocumentData = computed(() => this.selectedDocumentDetails());

	readonly brandsList = computed((): Array<{ id: number; label: string }> => {
		const doc = this.selectedDocumentData();
		const list = doc?.products?.list;
		if (!list) return [];
		const arr = Array.isArray(list) ? list : [list];
		const byId = new Map<number, string>();
		for (const item of arr) {
			const row = item as RefundRequestUpdProductItemOutput;
			const bid = row.brandId;
			if (bid != null && Number.isFinite(Number(bid))) {
				const id = Number(bid);
				const label = row.manufacturer?.trim() || `Бренд #${id}`;
				if (!byId.has(id)) {
					byId.set(id, label);
				}
			}
		}
		return [...byId.entries()]
			.sort((a, b) => a[1].localeCompare(b[1], 'ru'))
			.map(([id, label]) => ({ id, label }));
	});

	readonly productsForTable = computed(() => {
		const doc = this.selectedDocumentData();
		const reason = this.selectedReason();
		const brandId = this.selectedBrandId();
		const list = doc?.products?.list;
		if (!list) return [];
		let arr: RefundRequestUpdProductItemOutput[] = Array.isArray(list)
			? list
			: list
				? [list]
				: [];
		if (reason === '2' && brandId != null) {
			arr = arr.filter(i => Number(i?.brandId) === Number(brandId));
		}
		return arr;
	});

	/**
	 * Совместимость с горячей перезагрузкой:
	 * старый HMR-шаблон мог ещё ссылаться на `returnLetterFile()`,
	 * хотя блок вложений уже убран с create-page.
	 */
	readonly returnLetterFile = signal<File | null>(null);
	readonly otherDocumentsFiles = signal<File[]>([]);
	readonly requiredAttachmentsValidation = computed(() => ({
		hasReturnLetter: false,
		beforeInstallation: {
			packagePhoto: false,
			articlePhoto: false,
			damagePhotos: false,
		},
		afterInstallation: {
			vinPhoto: false,
			stoConclusion: false,
			orderNarad: false,
			damagePhotos: false,
		},
		requiresBeforeInstallation: false,
		requiresAfterInstallation: false,
		isValid: false,
	}));

	/** Можно создать черновик: выбраны документ, контакт, причина и есть хотя бы одна позиция с qtyReturn > 0 */
	readonly canContinue = computed(() => {
		const reason = this.selectedReason();
		if (!this.selectedDocumentData() || !this.selectedContact() || !reason) return false;
		if (reason === '2' && !this.selectedQualitySubtype()) return false;
		if (reason === '2') {
			const brands = this.brandsList();
			if (brands.length === 0 || this.selectedBrandId() == null) return false;
		}
		const products = this.productsForTable();
		const qty = this.productQuantities();
		return products.some((_, i) => (qty[i] ?? 0) > 0);
	});

	readonly createDraftLoading = signal(false);
	readonly createDraftError = signal<string | null>(null);

	constructor() {
		effect(
			() => {
				const accountId = this.accountStore.accountId();
				if (accountId == null) {
					return;
				}
				if (this.lastLoadedAccountId !== accountId) {
					this.lastLoadedAccountId = accountId;
					this.resetLoadedData();
					this.loadContractors();
				}
			},
			{ allowSignalWrites: true },
		);
		effect(
			() => {
				const c = this.selectedContractor();
				if (c?.code1c) this.loadUpds(c.code1c);
			},
			{ allowSignalWrites: true },
		);
	}

	private resetLoadedData(): void {
		this.contractors.set([]);
		this.selectedContractor.set(null);
		this.updsData.set(null);
		this.updsError.set(null);
		this.selectedContact.set(null);
		this.selectedDocumentOption.set(null);
		this.selectedDocumentDetails.set(null);
		this.selectedDocumentError.set(null);
		this.selectedReason.set(null);
		this.selectedQualitySubtype.set(null);
		this.selectedBrandId.set(null);
		this.productQuantities.set({});
		this.lastClampedProductIndex.set(null);
		this.returnLetterFile.set(null);
		this.otherDocumentsFiles.set([]);
		this.createDraftError.set(null);
	}

	onReturnLetterSelected(_event: Event): void {
		// HMR-compat: старый шаблон create-page мог вызывать этот обработчик до полного reload.
	}

	removeReturnLetter(): void {
		this.returnLetterFile.set(null);
	}

	onOtherDocumentsSelected(_event: Event): void {
		// HMR-compat: блок вложений больше не используется на create-page.
	}

	removeOtherDocument(index: number): void {
		this.otherDocumentsFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	private loadContractors(): void {
		if (USE_REFUND_FORM_MOCK_DATA) {
			this.contractorsLoading.set(false);
			this.contractors.set([MOCK_REFUND_CONTRACTOR]);
			this.selectedContractor.set(MOCK_REFUND_CONTRACTOR);
			return;
		}
		this.contractorsLoading.set(true);
		this.apollo
			.watchQuery<{ contractorsAccountCtx: ContractorOption[] }>({
				query: GET_CONTRACTORS_ACCOUNT_CTX,
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.contractorsLoading.set(false);
					this.contractors.set(res.data?.contractorsAccountCtx ?? []);
				},
				error: () => {
					this.contractorsLoading.set(false);
					this.contractors.set([]);
				},
			});
	}

	private loadUpds(contractorCode: string): void {
		if (USE_REFUND_FORM_MOCK_DATA) {
			this.applyMockFindUpds();
			return;
		}
		this.updsLoading.set(true);
		this.updsError.set(null);
		this.updsData.set(null);
		this.selectedContact.set(null);
		this.selectedDocumentOption.set(null);
		this.selectedDocumentDetails.set(null);
		this.selectedDocumentError.set(null);
		this.selectedBrandId.set(null);
		this.productQuantities.set({});
		this.lastClampedProductIndex.set(null);

		const dateEnd = new Date();
		const dateBegin = new Date();
		dateBegin.setFullYear(dateBegin.getFullYear() - 1);
		const dateBeginStr = dateBegin.toISOString().slice(0, 10);
		const dateEndStr = dateEnd.toISOString().slice(0, 10);

		this.apollo
			.watchQuery<{ findUpds: FindUpdsData }>({
				query: FIND_UPDS,
				variables: {
					contractorCode,
					dateBegin: dateBeginStr,
					dateEnd: dateEndStr,
				},
				fetchPolicy: 'network-only',
			})
			.valueChanges.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.updsLoading.set(false);
					const data = res.data?.findUpds;
					if (data) this.updsData.set(data);
				},
				error: (err: { message?: string }) => {
					this.updsLoading.set(false);
					this.updsError.set(err?.message ?? 'Ошибка загрузки документов');
				},
			});
	}

	/** Подстановка мокового ответа findUpds + первый контакт/документ и 1 шт к первой позиции. */
	private applyMockFindUpds(): void {
		this.updsLoading.set(false);
		this.updsError.set(null);
		const data: FindUpdsData = JSON.parse(
			JSON.stringify(MOCK_REFUND_FIND_UPDS),
		) as FindUpdsData;
		this.updsData.set(data);
		const contacts = data.contacts?.list ?? [];
		const docs = data.updDocuments ?? [];
		if (contacts[0]) this.selectedContact.set(contacts[0]);
		if (docs[0]) {
			this.selectedDocumentOption.set(docs[0]);
			this.selectedDocumentDetails.set(docs[0]);
			this.onReasonChange('1');
			this.selectedBrandId.set(null);
			this.productQuantities.set({ 0: 1 });
			this.lastClampedProductIndex.set(null);
		}
	}

	onContractorChange(value: ContractorOption | null): void {
		this.selectedContractor.set(value ?? null);
	}

	onContactChange(value: unknown): void {
		this.selectedContact.set(value ?? null);
		this.selectedDocumentOption.set(null);
		this.selectedDocumentDetails.set(null);
		this.selectedDocumentError.set(null);
		this.selectedBrandId.set(null);
		this.productQuantities.set({});
		this.lastClampedProductIndex.set(null);
		this.onReasonChange(null);
	}

	onReasonChange(value: string | null): void {
		this.selectedReason.set(value);
		this.refundForm.patchValue(
			{ reasonId: value != null ? Number(value) : null },
			{ emitEvent: false },
		);
		if (value !== '2') {
			this.selectedQualitySubtype.set(null);
			this.refundForm.patchValue({ qualitySubtype: null }, { emitEvent: false });
		}
	}

	onQualitySubtypeChange(value: RefundRequestQualitySubtype | null): void {
		this.selectedQualitySubtype.set(value);
		this.refundForm.patchValue({ qualitySubtype: value }, { emitEvent: false });
	}

	onDocumentChange(value: unknown): void {
		const doc = (value as RefundRequestUpdDocumentOutput | null) ?? null;
		this.selectedDocumentOption.set(doc);
		this.selectedDocumentDetails.set(null);
		this.selectedDocumentError.set(null);
		this.selectedBrandId.set(null);
		this.productQuantities.set({});
		this.lastClampedProductIndex.set(null);
		this.onReasonChange(null);
		this.refundForm.patchValue(
			{
				document: {
					documentNumber: doc?.documentNumber ?? null,
					documentDate: doc?.documentDate ?? null,
					realizationId: doc?.realizationId ?? null,
				},
			},
			{ emitEvent: false },
		);
		const onecId = doc?.onecId?.trim();
		if (!onecId) {
			this.selectedDocumentError.set(
				'У реализации не заполнен идентификатор 1С (onecId). Обратитесь в поддержку.',
			);
			return;
		}
		const contractorCode = this.selectedContractor()?.code1c;
		if (contractorCode) {
			this.loadDocumentDetails(contractorCode, onecId);
		}
	}

	private loadDocumentDetails(contractorCode: string, onecId: string): void {
		this.selectedDocumentLoading.set(true);
		this.selectedDocumentError.set(null);
		this.apollo
			.query<{ findUpdDocumentByOnecId: RefundRequestUpdDocumentOutput | null }>({
				query: FIND_UPD_DOCUMENT_BY_ONEC_ID,
				variables: { contractorCode, onecId },
				fetchPolicy: 'network-only',
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					this.selectedDocumentLoading.set(false);
					const doc = res.data?.findUpdDocumentByOnecId;
					if (!doc) {
						this.selectedDocumentError.set(
							'Не удалось загрузить товары по выбранному документу',
						);
						return;
					}
					const selectedDoc = this.selectedDocumentOption();
					const realizationId = doc.realizationId ?? selectedDoc?.realizationId ?? null;
					const resolvedDoc: RefundRequestUpdDocumentOutput = {
						...doc,
						realizationId,
					};
					this.selectedDocumentDetails.set(resolvedDoc);
					this.refundForm.patchValue(
						{
							document: {
								documentNumber: resolvedDoc.documentNumber ?? null,
								documentDate: resolvedDoc.documentDate ?? null,
								realizationId,
							},
						},
						{ emitEvent: false },
					);
				},
				error: (err: { message?: string }) => {
					this.selectedDocumentLoading.set(false);
					this.selectedDocumentError.set(
						err?.message ?? 'Ошибка загрузки данных документа',
					);
				},
			});
	}

	contactLabel(contact: unknown): string {
		const c = contact as RefundRequestUpdContactOutput;
		const pos = c?.position ?? '';
		const name = c?.fullName ?? '';
		return [pos, name].filter(Boolean).join(' ') || '—';
	}

	formatDate(v: unknown): string {
		if (!v) return '—';
		try {
			const raw = String(v).trim();
			const d = /^\d+$/.test(raw) ? new Date(Number(raw)) : new Date(raw);
			return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('ru-RU');
		} catch {
			return String(v);
		}
	}

	docKey(doc: unknown): string {
		const d = doc as RefundRequestUpdDocumentOutput;
		const id = d?.onecId?.trim();
		if (id) return id;
		return (
			[d?.documentNumber, d?.documentDate].filter(Boolean).join('_') || String(Math.random())
		);
	}

	getDocNumber(doc: unknown): string {
		return (doc as RefundRequestUpdDocumentOutput)?.documentNumber ?? '—';
	}

	getDocLabel(doc: unknown): string {
		const d = doc as RefundRequestUpdDocumentOutput;
		const documentNumber = d?.documentNumber ?? '—';
		const sourceDocumentNumber = d?.sourceDocumentNumber?.trim();
		if (d?.hasBase && sourceDocumentNumber) {
			return `${documentNumber} корректировка по документу ${sourceDocumentNumber}`;
		}
		return documentNumber;
	}

	getDocDate(doc: unknown): string | undefined {
		return (doc as RefundRequestUpdDocumentOutput)?.documentDate;
	}

	getItemBrand(item: RefundRequestUpdProductItemOutput | unknown): string {
		return (item as RefundRequestUpdProductItemOutput)?.manufacturer ?? '';
	}

	/** OEM каталога — в заявку на возврат. */
	getItemArticle(item: RefundRequestUpdProductItemOutput | unknown): string {
		return (item as RefundRequestUpdProductItemOutput)?.article ?? '';
	}

	/** Артикул как в УПД (1С); если пусто — показываем article. */
	getItemArticleDisplay(item: RefundRequestUpdProductItemOutput | unknown): string {
		const i = item as RefundRequestUpdProductItemOutput;
		const a = i?.onecArticle?.trim();
		return a || i?.article || '';
	}

	getItemName(item: RefundRequestUpdProductItemOutput | unknown): string {
		return (item as RefundRequestUpdProductItemOutput)?.nomenclatureName ?? '';
	}

	getItemQty(item: RefundRequestUpdProductItemOutput | unknown): number {
		const q = Number((item as RefundRequestUpdProductItemOutput)?.quantity);
		return Number.isFinite(q) ? q : 0;
	}

	/** Максимум для поля «К возврату» — остаток после учёта возвратов в 1С; иначе количество из УПД. */
	getItemAvailableForReturn(item: RefundRequestUpdProductItemOutput | unknown): number {
		const i = item as RefundRequestUpdProductItemOutput;
		const a = Number(i?.quantityAvailableForReturn);
		if (Number.isFinite(a)) {
			return Math.max(0, a);
		}
		return this.getItemQty(item);
	}

	getItemPrice(item: RefundRequestUpdProductItemOutput | unknown): number | string {
		const p = (item as RefundRequestUpdProductItemOutput)?.price;
		return p != null ? p : '—';
	}

	/** Номер ГТД (для шаблона и payload) */
	getItemGtd(item: RefundRequestUpdProductItemOutput | unknown): string | undefined {
		const g = (item as RefundRequestUpdProductItemOutput)?.gtdNumber;
		return g && String(g).trim() !== '' ? String(g).trim() : undefined;
	}

	itemKey(item: RefundRequestUpdProductItemOutput | unknown): string {
		const i = item as RefundRequestUpdProductItemOutput;
		return (
			[i?.nomenclatureCode, i?.gtdNumber].filter(Boolean).join('_') || String(Math.random())
		);
	}

	getProductQty(index: number): number {
		return this.productQuantities()[index] ?? 0;
	}

	setProductQty(index: number, value: number | string, maxQty: number): void {
		const n = typeof value === 'string' ? parseInt(value, 10) : value;
		const raw = isNaN(n) ? 0 : Math.max(0, n);
		const clamped = maxQty >= 0 ? Math.min(raw, maxQty) : raw;
		this.productQuantities.update(prev => ({ ...prev, [index]: clamped }));
		this.lastClampedProductIndex.set(raw > clamped ? index : null);
	}

	private buildGeneratePayload(): GenerateRefundDocumentPayload | null {
		const contractor = this.selectedContractor();
		const contact = this.selectedContact() as RefundRequestUpdContactOutput | null;
		const doc = this.selectedDocumentData();
		const reason = this.selectedReason();
		const qualitySubtype = this.selectedQualitySubtype();
		const brandId = this.selectedBrandId();
		const products = this.productsForTable();
		const qtyMap = this.productQuantities();
		if (!contractor || !contact || !doc) return null;
		if (reason !== '1' && reason !== '2') return null;
		if (reason === '2' && !qualitySubtype) return null;
		if (reason === '2' && (brandId == null || !Number.isFinite(Number(brandId)))) return null;
		const docNumber = doc.documentNumber ?? '';
		const docDate = doc.documentDate ?? '';
		const reasonId = reason === '2' ? 2 : 1;
		const realizationId =
			doc.realizationId != null && Number.isFinite(Number(doc.realizationId))
				? Number(doc.realizationId)
				: undefined;
		const productPayload = products
			.map((item, idx) => {
				const qtyPurchasedRaw = this.getItemQty(item);
				const qtyPurchased = Math.max(0, Math.floor(Number(qtyPurchasedRaw) || 0));
				const qtyMaxReturn = this.getItemAvailableForReturn(item);
				const qtyReturn = Math.min(
					qtyMaxReturn,
					Math.max(0, Math.floor(Number(qtyMap[idx]) || 0)),
				);
				const line = item as RefundRequestUpdProductItemOutput;
				return {
					article: this.getItemArticle(item).trim() || undefined,
					nomenclatureCode: line?.nomenclatureCode?.trim() || undefined,
					productId: line?.productId ?? undefined,
					brandId: line?.brandId ?? undefined,
					name: this.getItemName(item).trim() || undefined,
					qtyPurchased,
					qtyReturn,
					price: Number(this.getItemPrice(item)) || undefined,
					gtd: this.getItemGtd(item) ?? undefined,
				};
			})
			.filter(p => p.qtyReturn > 0);
		if (productPayload.length === 0) return null;
		return {
			contractor: {
				title: contractor.title ?? undefined,
				fullName: contractor.fullName?.trim() || contractor.title?.trim() || undefined,
				code1c: contractor.code1c ?? undefined,
			},
			contact: {
				fullName: contact.fullName ?? undefined,
				position: contact.position ?? undefined,
				fullNameRp: contact.fullNameRp ?? undefined,
				positionRp: contact.positionRp ?? undefined,
			},
			document: { documentNumber: docNumber, documentDate: docDate, realizationId },
			reasonId,
			qualitySubtype: reason === '2' ? (qualitySubtype ?? undefined) : undefined,
			brandId: reason === '2' ? (brandId ?? undefined) : undefined,
			products: productPayload,
		};
	}

	onSubmit(): void {
		const requestFormData = this.buildGeneratePayload();
		if (!requestFormData) return;
		this.createDraftError.set(null);
		this.createDraftLoading.set(true);
		this.apollo
			.mutate<{
				createRefundRequest: {
					id: RefundRequestId;
					uuid?: string | null;
					statusId: number;
					isDraft: boolean;
				};
			}>({
				mutation: CREATE_REFUND_REQUEST,
				variables: {
					input: {
						formData: requestFormData,
					},
				},
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: mutationRes => {
					this.createDraftLoading.set(false);
					const created = mutationRes.data?.createRefundRequest;
					if (created?.id != null) {
						const key = created.uuid ?? String(created.id);
						this.router.navigate(['/layout/profile/refunds', key], {
							queryParamsHandling: 'merge',
						});
					} else {
						this.createDraftError.set('Черновик не создан');
					}
				},
				error: (err: { message?: string }) => {
					this.createDraftLoading.set(false);
					this.createDraftError.set(err?.message ?? 'Ошибка создания черновика');
				},
			});
	}
}
