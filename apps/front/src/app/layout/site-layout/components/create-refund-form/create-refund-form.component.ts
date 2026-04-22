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
import { HttpClient } from '@angular/common/http';
import { Apollo } from 'apollo-angular';
import {
	GET_CONTRACTORS_ACCOUNT_CTX,
	FIND_UPDS,
	FIND_UPD_DOCUMENT_BY_ONEC_ID,
	GENERATE_REFUND_DOCUMENTS,
	CREATE_REFUND_REQUEST,
} from '../../graphql';
import { AccountStore } from '../../stores';
import { environment } from '@environments/environment';
import { AuthenticationService } from '../../../../core/services/authentication.service';
import { RefundRequestQualitySubtype } from '@common/back-gql/graphql';
import type {
	RefundRequestFindUpdsOutput,
	RefundRequestAttachmentRefInput,
	RefundRequestQualityAttachmentsInput,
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

/** Payload для generateRefundDocuments (ключи как в старом бэкенде / шаблоне). */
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

interface UploadedAttachmentRef {
	id: string;
	fileName: string;
}

type RefundAttachmentGroupKey =
	| 'returnLetter'
	| 'other'
	| 'beforeInstallationPackagePhoto'
	| 'beforeInstallationArticlePhoto'
	| 'beforeInstallationDamagePhotos'
	| 'afterInstallationVinPhoto'
	| 'afterInstallationMileagePhoto'
	| 'afterInstallationStoConclusion'
	| 'afterInstallationOrderNarad'
	| 'afterInstallationDamagePhotos'
	| 'afterInstallationRelatedComponentPhotos';

interface LocalAttachmentRef {
	id: string;
	name: string;
	size: number;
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
	private readonly authService = inject(AuthenticationService);
	private readonly http = inject(HttpClient);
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
	readonly qualitySubtypeEnum = RefundRequestQualitySubtype;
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

	/**
	 * Краткая строка причины для блока «к письму на возврат» в форме (не docx).
	 * Показываем после выбора причины; для «Качества» — с уточнением до/после, если уже выбрано.
	 */
	readonly letterHeaderReasonText = computed((): string | null => {
		const r = this.selectedReason();
		if (!r) {
			return null;
		}
		if (r === '1') {
			return 'Нет потребности';
		}
		if (r === '2') {
			const st = this.selectedQualitySubtype();
			if (st === RefundRequestQualitySubtype.BeforeInstallation) {
				return 'Качество — до установки';
			}
			if (st === RefundRequestQualitySubtype.AfterInstallation) {
				return 'Качество — после установки';
			}
			return 'Качество';
		}
		return null;
	});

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

	readonly downloadDocumentsLoading = signal(false);
	readonly downloadDocumentsError = signal<string | null>(null);

	/** Можно скачивать документы: выбраны документ, контакт, причина возврата и есть хотя бы одна позиция с qtyReturn > 0 */
	readonly canDownloadDocuments = computed(() => {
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

	/** Письмо на возврат (обязательно) — один файл */
	readonly returnLetterFile = signal<File | null>(null);
	/** Прочие документы (необязательно) — несколько файлов */
	readonly otherDocumentsFiles = signal<File[]>([]);
	readonly beforeInstallationPackagePhotoFiles = signal<File[]>([]);
	readonly beforeInstallationArticlePhotoFiles = signal<File[]>([]);
	readonly beforeInstallationDamagePhotosFiles = signal<File[]>([]);
	readonly afterInstallationVinPhotoFiles = signal<File[]>([]);
	readonly afterInstallationMileagePhotoFiles = signal<File[]>([]);
	readonly afterInstallationStoConclusionFiles = signal<File[]>([]);
	readonly afterInstallationOrderNaradFiles = signal<File[]>([]);
	readonly afterInstallationDamagePhotosFiles = signal<File[]>([]);
	readonly afterInstallationRelatedComponentPhotosFiles = signal<File[]>([]);

	readonly requiredAttachmentsValidation = computed(() => {
		const reason = this.selectedReason();
		const qualitySubtype = this.selectedQualitySubtype();
		const hasReturnLetter = this.returnLetterFile() !== null;
		const beforeInstallation = {
			packagePhoto: this.beforeInstallationPackagePhotoFiles().length > 0,
			articlePhoto: this.beforeInstallationArticlePhotoFiles().length > 0,
			damagePhotos: this.beforeInstallationDamagePhotosFiles().length > 0,
		};
		const afterInstallation = {
			vinPhoto: this.afterInstallationVinPhotoFiles().length > 0,
			mileagePhoto: this.afterInstallationMileagePhotoFiles().length > 0,
			stoConclusion: this.afterInstallationStoConclusionFiles().length > 0,
			orderNarad: this.afterInstallationOrderNaradFiles().length > 0,
			damagePhotos: this.afterInstallationDamagePhotosFiles().length > 0,
		};
		const requiresBeforeInstallation =
			reason === '2' && qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation;
		const requiresAfterInstallation =
			reason === '2' && qualitySubtype === RefundRequestQualitySubtype.AfterInstallation;
		return {
			hasReturnLetter,
			beforeInstallation,
			afterInstallation,
			requiresBeforeInstallation,
			requiresAfterInstallation,
			isValid:
				hasReturnLetter &&
				(!requiresBeforeInstallation ||
					(beforeInstallation.packagePhoto &&
						beforeInstallation.articlePhoto &&
						beforeInstallation.damagePhotos)) &&
				(!requiresAfterInstallation ||
					(afterInstallation.vinPhoto &&
						afterInstallation.mileagePhoto &&
						afterInstallation.stoConclusion &&
						afterInstallation.orderNarad &&
						afterInstallation.damagePhotos)),
		};
	});

	/** Можно подать заявку: заполнены обязательные поля и обязательные вложения */
	readonly canSubmitRequest = computed(
		() => this.canDownloadDocuments() && this.requiredAttachmentsValidation().isValid,
	);

	readonly submitRequestLoading = signal(false);
	readonly submitRequestError = signal<string | null>(null);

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
		this.beforeInstallationPackagePhotoFiles.set([]);
		this.beforeInstallationArticlePhotoFiles.set([]);
		this.beforeInstallationDamagePhotosFiles.set([]);
		this.afterInstallationVinPhotoFiles.set([]);
		this.afterInstallationMileagePhotoFiles.set([]);
		this.afterInstallationStoConclusionFiles.set([]);
		this.afterInstallationOrderNaradFiles.set([]);
		this.afterInstallationDamagePhotosFiles.set([]);
		this.afterInstallationRelatedComponentPhotosFiles.set([]);
		this.submitRequestError.set(null);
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
			this.beforeInstallationPackagePhotoFiles.set([]);
			this.beforeInstallationArticlePhotoFiles.set([]);
			this.beforeInstallationDamagePhotosFiles.set([]);
			this.afterInstallationVinPhotoFiles.set([]);
			this.afterInstallationMileagePhotoFiles.set([]);
			this.afterInstallationStoConclusionFiles.set([]);
			this.afterInstallationOrderNaradFiles.set([]);
			this.afterInstallationDamagePhotosFiles.set([]);
			this.afterInstallationRelatedComponentPhotosFiles.set([]);
		}
	}

	onQualitySubtypeChange(value: RefundRequestQualitySubtype | null): void {
		this.selectedQualitySubtype.set(value);
		this.refundForm.patchValue({ qualitySubtype: value }, { emitEvent: false });
		if (value === RefundRequestQualitySubtype.BeforeInstallation) {
			this.afterInstallationVinPhotoFiles.set([]);
			this.afterInstallationMileagePhotoFiles.set([]);
			this.afterInstallationStoConclusionFiles.set([]);
			this.afterInstallationOrderNaradFiles.set([]);
			this.afterInstallationDamagePhotosFiles.set([]);
			this.afterInstallationRelatedComponentPhotosFiles.set([]);
		}
		if (value === RefundRequestQualitySubtype.AfterInstallation) {
			this.beforeInstallationPackagePhotoFiles.set([]);
			this.beforeInstallationArticlePhotoFiles.set([]);
			this.beforeInstallationDamagePhotosFiles.set([]);
		}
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

	onReturnLetterSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const file = input.files?.[0];
		if (file) this.returnLetterFile.set(file);
		input.value = '';
	}

	removeReturnLetter(): void {
		this.returnLetterFile.set(null);
	}

	onOtherDocumentsSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length) this.otherDocumentsFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeOtherDocument(index: number): void {
		this.otherDocumentsFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onBeforeInstallationPackagePhotoSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.beforeInstallationPackagePhotoFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeBeforeInstallationPackagePhoto(index: number): void {
		this.beforeInstallationPackagePhotoFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onBeforeInstallationArticlePhotoSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.beforeInstallationArticlePhotoFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeBeforeInstallationArticlePhoto(index: number): void {
		this.beforeInstallationArticlePhotoFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onBeforeInstallationDamagePhotosSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.beforeInstallationDamagePhotosFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeBeforeInstallationDamagePhoto(index: number): void {
		this.beforeInstallationDamagePhotosFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationVinPhotoSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length) this.afterInstallationVinPhotoFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationVinPhoto(index: number): void {
		this.afterInstallationVinPhotoFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationMileagePhotoSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.afterInstallationMileagePhotoFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationMileagePhoto(index: number): void {
		this.afterInstallationMileagePhotoFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationStoConclusionSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.afterInstallationStoConclusionFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationStoConclusion(index: number): void {
		this.afterInstallationStoConclusionFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationOrderNaradSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length) this.afterInstallationOrderNaradFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationOrderNarad(index: number): void {
		this.afterInstallationOrderNaradFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationDamagePhotosSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.afterInstallationDamagePhotosFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationDamagePhoto(index: number): void {
		this.afterInstallationDamagePhotosFiles.update(prev => prev.filter((_, i) => i !== index));
	}

	onAfterInstallationRelatedComponentPhotosSelected(event: Event): void {
		const input = event.target as HTMLInputElement;
		const files = input.files ? Array.from(input.files) : [];
		if (files.length)
			this.afterInstallationRelatedComponentPhotosFiles.update(prev => [...prev, ...files]);
		input.value = '';
	}

	removeAfterInstallationRelatedComponentPhoto(index: number): void {
		this.afterInstallationRelatedComponentPhotosFiles.update(prev =>
			prev.filter((_, i) => i !== index),
		);
	}

	private buildAttachmentRefs(
		uploadedFiles: UploadedAttachmentRef[],
		sourceFiles: File[],
		startIndex: number,
	): { refs: LocalAttachmentRef[]; nextIndex: number } | null {
		if (sourceFiles.length === 0) {
			return { refs: [], nextIndex: startIndex };
		}
		const refs = sourceFiles.map((sourceFile, offset) => {
			const uploaded = uploadedFiles[startIndex + offset];
			if (!uploaded) {
				return null;
			}
			return {
				id: uploaded.id,
				name: uploaded.fileName || sourceFile.name,
				size: sourceFile.size,
			};
		});
		if (refs.some(item => item === null)) {
			return null;
		}
		return {
			refs: refs.filter((item): item is LocalAttachmentRef => item !== null),
			nextIndex: startIndex + sourceFiles.length,
		};
	}

	private mapAttachmentRefsForInput(
		refs: LocalAttachmentRef[],
	): RefundRequestAttachmentRefInput[] {
		return refs.map(ref => ({
			id: ref.id,
			fileName: ref.name || undefined,
		}));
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

	downloadDocuments(): void {
		const payload = this.buildGeneratePayload();
		if (!payload) return;
		this.downloadDocumentsError.set(null);
		this.downloadDocumentsLoading.set(true);
		this.apollo
			.mutate<{ generateRefundDocuments: { downloadUrl: string } }>({
				mutation: GENERATE_REFUND_DOCUMENTS,
				variables: { input: payload },
			})
			.subscribe({
				next: res => {
					this.downloadDocumentsLoading.set(false);
					const url = res.data?.generateRefundDocuments?.downloadUrl;
					if (url) {
						const base = (environment.apiUrl ?? '').replace(/\/$/, '');
						const fullUrl = base + (url.startsWith('/') ? url : `/${url}`);
						const token = this.authService.getAccessToken();
						fetch(fullUrl, {
							headers: token ? { Authorization: `Bearer ${token}` } : {},
							credentials: 'include',
						})
							.then(r =>
								r.ok ? r.blob() : Promise.reject(new Error('Download failed')),
							)
							.then(blob => {
								const u = URL.createObjectURL(blob);
								const a = document.createElement('a');
								a.href = u;
								a.download = 'Документы_возврат.zip';
								a.click();
								URL.revokeObjectURL(u);
							})
							.catch(() =>
								this.downloadDocumentsError.set('Не удалось скачать файл'),
							);
					}
				},
				error: (err: { message?: string }) => {
					this.downloadDocumentsLoading.set(false);
					this.downloadDocumentsError.set(err?.message ?? 'Ошибка генерации документов');
				},
			});
	}

	onSubmit(): void {
		const requestFormData = this.buildGeneratePayload();
		const letter = this.returnLetterFile();
		const others = this.otherDocumentsFiles();
		const qualitySubtype = this.selectedQualitySubtype();
		const beforeInstallationPackagePhoto = this.beforeInstallationPackagePhotoFiles();
		const beforeInstallationArticlePhoto = this.beforeInstallationArticlePhotoFiles();
		const beforeInstallationDamagePhotos = this.beforeInstallationDamagePhotosFiles();
		const afterInstallationVinPhoto = this.afterInstallationVinPhotoFiles();
		const afterInstallationMileagePhoto = this.afterInstallationMileagePhotoFiles();
		const afterInstallationStoConclusion = this.afterInstallationStoConclusionFiles();
		const afterInstallationOrderNarad = this.afterInstallationOrderNaradFiles();
		const afterInstallationDamagePhotos = this.afterInstallationDamagePhotosFiles();
		const afterInstallationRelatedComponentPhotos =
			this.afterInstallationRelatedComponentPhotosFiles();
		if (!requestFormData || !letter) return;
		this.submitRequestError.set(null);
		this.submitRequestLoading.set(true);
		const uploadFilesByGroup: Array<{ group: RefundAttachmentGroupKey; files: File[] }> = [
			{ group: 'returnLetter', files: [letter] },
			{ group: 'other', files: others },
			{
				group: 'beforeInstallationPackagePhoto',
				files:
					qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation
						? beforeInstallationPackagePhoto
						: [],
			},
			{
				group: 'beforeInstallationArticlePhoto',
				files:
					qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation
						? beforeInstallationArticlePhoto
						: [],
			},
			{
				group: 'beforeInstallationDamagePhotos',
				files:
					qualitySubtype === RefundRequestQualitySubtype.BeforeInstallation
						? beforeInstallationDamagePhotos
						: [],
			},
			{
				group: 'afterInstallationVinPhoto',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationVinPhoto
						: [],
			},
			{
				group: 'afterInstallationMileagePhoto',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationMileagePhoto
						: [],
			},
			{
				group: 'afterInstallationStoConclusion',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationStoConclusion
						: [],
			},
			{
				group: 'afterInstallationOrderNarad',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationOrderNarad
						: [],
			},
			{
				group: 'afterInstallationDamagePhotos',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationDamagePhotos
						: [],
			},
			{
				group: 'afterInstallationRelatedComponentPhotos',
				files:
					qualitySubtype === RefundRequestQualitySubtype.AfterInstallation
						? afterInstallationRelatedComponentPhotos
						: [],
			},
		];
		const allFiles = uploadFilesByGroup.flatMap(group => group.files);
		const formDataUpload = new FormData();
		allFiles.forEach(f => formDataUpload.append('files', f));
		const base = (environment.apiUrl ?? '').replace(/\/$/, '');
		const uploadUrl = `${base}/refund/attachments/upload`;
		const token = this.authService.getAccessToken();
		const headers: Record<string, string> = {};
		if (token) headers['Authorization'] = `Bearer ${token}`;
		this.http
			.post<{ files: UploadedAttachmentRef[] }>(uploadUrl, formDataUpload, {
				headers,
				withCredentials: true,
			})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: res => {
					const uploadedFiles = res.files ?? [];
					if (uploadedFiles.length === 0) {
						this.submitRequestLoading.set(false);
						this.submitRequestError.set('Не получены идентификаторы файлов');
						return;
					}
					let currentIndex = 0;
					const groupedRefs = new Map<RefundAttachmentGroupKey, LocalAttachmentRef[]>();
					for (const groupEntry of uploadFilesByGroup) {
						const built = this.buildAttachmentRefs(
							uploadedFiles,
							groupEntry.files,
							currentIndex,
						);
						if (!built) {
							this.submitRequestLoading.set(false);
							this.submitRequestError.set(
								'Не удалось сопоставить загруженные файлы с группами вложений',
							);
							return;
						}
						groupedRefs.set(groupEntry.group, built.refs);
						currentIndex = built.nextIndex;
					}
					const returnLetterRefs = groupedRefs.get('returnLetter') ?? [];
					const returnLetterAttachment = returnLetterRefs[0];
					if (!returnLetterAttachment) {
						this.submitRequestLoading.set(false);
						this.submitRequestError.set(
							'Не получен идентификатор файла письма на возврат',
						);
						return;
					}
					const otherAttachments = this.mapAttachmentRefsForInput(
						groupedRefs.get('other') ?? [],
					);
					const beforeInstallationPackagePhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('beforeInstallationPackagePhoto') ?? [],
					);
					const beforeInstallationArticlePhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('beforeInstallationArticlePhoto') ?? [],
					);
					const beforeInstallationDamagePhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('beforeInstallationDamagePhotos') ?? [],
					);
					const afterInstallationVinPhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('afterInstallationVinPhoto') ?? [],
					);
					const afterInstallationMileagePhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('afterInstallationMileagePhoto') ?? [],
					);
					const afterInstallationStoConclusionRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('afterInstallationStoConclusion') ?? [],
					);
					const afterInstallationOrderNaradRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('afterInstallationOrderNarad') ?? [],
					);
					const afterInstallationDamagePhotoRefs = this.mapAttachmentRefsForInput(
						groupedRefs.get('afterInstallationDamagePhotos') ?? [],
					);
					const afterInstallationRelatedComponentPhotoRefs =
						this.mapAttachmentRefsForInput(
							groupedRefs.get('afterInstallationRelatedComponentPhotos') ?? [],
						);
					let qualityAttachments: RefundRequestQualityAttachmentsInput | undefined;
					if (
						beforeInstallationPackagePhotoRefs.length > 0 ||
						beforeInstallationArticlePhotoRefs.length > 0 ||
						beforeInstallationDamagePhotoRefs.length > 0 ||
						afterInstallationVinPhotoRefs.length > 0 ||
						afterInstallationMileagePhotoRefs.length > 0 ||
						afterInstallationStoConclusionRefs.length > 0 ||
						afterInstallationOrderNaradRefs.length > 0 ||
						afterInstallationDamagePhotoRefs.length > 0 ||
						afterInstallationRelatedComponentPhotoRefs.length > 0
					) {
						qualityAttachments = {
							beforeInstallationPackagePhoto:
								beforeInstallationPackagePhotoRefs.length > 0
									? beforeInstallationPackagePhotoRefs
									: undefined,
							beforeInstallationArticlePhoto:
								beforeInstallationArticlePhotoRefs.length > 0
									? beforeInstallationArticlePhotoRefs
									: undefined,
							beforeInstallationDamagePhotos:
								beforeInstallationDamagePhotoRefs.length > 0
									? beforeInstallationDamagePhotoRefs
									: undefined,
							afterInstallationVinPhoto:
								afterInstallationVinPhotoRefs.length > 0
									? afterInstallationVinPhotoRefs
									: undefined,
							afterInstallationMileagePhoto:
								afterInstallationMileagePhotoRefs.length > 0
									? afterInstallationMileagePhotoRefs
									: undefined,
							afterInstallationStoConclusion:
								afterInstallationStoConclusionRefs.length > 0
									? afterInstallationStoConclusionRefs
									: undefined,
							afterInstallationOrderNarad:
								afterInstallationOrderNaradRefs.length > 0
									? afterInstallationOrderNaradRefs
									: undefined,
							afterInstallationDamagePhotos:
								afterInstallationDamagePhotoRefs.length > 0
									? afterInstallationDamagePhotoRefs
									: undefined,
							afterInstallationRelatedComponentPhotos:
								afterInstallationRelatedComponentPhotoRefs.length > 0
									? afterInstallationRelatedComponentPhotoRefs
									: undefined,
						};
					}
					this.apollo
						.mutate<{
							createRefundRequest: {
								id: RefundRequestId;
								uuid?: string;
								documentNumber: string;
							};
						}>({
							mutation: CREATE_REFUND_REQUEST,
							variables: {
								input: {
									formData: requestFormData as unknown as Record<string, unknown>,
									returnLetterFileId: returnLetterAttachment.id,
									returnLetterFileName: returnLetterAttachment.name,
									otherAttachmentIds: otherAttachments.map(file => file.id),
									otherAttachments,
									qualityAttachments,
								},
							},
						})
						.pipe(takeUntilDestroyed(this.destroyRef))
						.subscribe({
							next: mutationRes => {
								this.submitRequestLoading.set(false);
								const created = mutationRes.data?.createRefundRequest;
								if (created?.id != null) {
									const key = created.uuid ?? String(created.id);
									this.router.navigate(['/layout/profile/refunds', key], {
										queryParamsHandling: 'merge',
									});
								} else {
									this.submitRequestError.set('Заявка не создана');
								}
							},
							error: (err: { message?: string }) => {
								this.submitRequestLoading.set(false);
								this.submitRequestError.set(
									err?.message ?? 'Ошибка создания заявки',
								);
							},
						});
				},
				error: (err: { message?: string }) => {
					this.submitRequestLoading.set(false);
					this.submitRequestError.set(err?.message ?? 'Ошибка загрузки файлов');
				},
			});
	}
}
