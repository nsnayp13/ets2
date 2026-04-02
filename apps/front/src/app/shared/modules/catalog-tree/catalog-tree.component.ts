import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	EventEmitter,
	Input,
	Output,
	signal,
	ViewChild,
	computed,
	effect,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import type { TreeNode } from 'primeng/api';
import { TreeComponent as LibTree } from '@ui/components/tree/tree.component';
import { CatalogProductsComponent } from '../../components/catalog-products/catalog-products.component';
import { environment } from '../../../../environments/environment';
import { Splitter } from 'primeng/splitter';
import { CardComponent } from '@ui/components/card/card.component';
import { SelectButtonComponent } from '@ui/components/select-button/select-button.component';
import { CoordinatesImageComponent } from './coordinates-image/coordinates-image.component';
import { FormsModule } from '@angular/forms';
import type { CatalogLevelOutput, CatalogProductOutput } from '@common/back-gql/graphql';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { PanZoomComponent } from '@ui/components/pan-zoom/pan-zoom.component';
import type { PanZoomModel } from '@ui/components/pan-zoom/types';
import { LoggerService } from '../../../core/services/logger.service';
import { CatalogFacade } from '../../facades/catalog.facade';
import { CatalogProductsStore } from '../../signal-store/catalog-products.signal-store';

// Strong types for event payloads (avoid any)
type NodeDataWithImage = { imagePath?: string | null };
type NodeWithKey = { key?: string | number; data?: NodeDataWithImage };
type NodeClickPayload = string | number | null | undefined | NodeWithKey;
type ProductClickPayload = { placemarkX?: number | null; placemarkY?: number | null };

function normalizedActionType(value: unknown): string {
	if (value == null) return '';
	if (typeof value === 'string') return value.trim().toUpperCase();
	if (typeof value === 'object' && value !== null && 'value' in value) {
		return String((value as { value?: unknown }).value ?? '')
			.trim()
			.toUpperCase();
	}
	return String(value).trim().toUpperCase();
}

/** Пропсы при открытии в popup: сервис передаёт один объект componentProps. */
interface CatalogTreeComponentProps {
	nodeClickCallback?: (nodeId: string | number | null) => void;
	styleClass?: string;
	treeStyleClass?: string;
	catalogProductsStyleClass?: string;
	panZoomStyleClass?: string;
	[key: string]: unknown;
}

@Component({
	selector: 'ets-catalog-tree',
	standalone: true,
	imports: [
		CommonModule,
		LibTree,
		CatalogProductsComponent,
		Splitter,
		CardComponent,
		SelectButtonComponent,
		FormsModule,
		CoordinatesImageComponent,
		CaptionComponent,
		PanZoomComponent,
	],
	templateUrl: './catalog-tree.component.html',
	styleUrl: './catalog-tree.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogTreeComponent {
	/**
	 * Задаёт фон, отступы, размеры и т.д. для всего блока каталога и внутренних панелей сплиттера.
	 */
	@Input() styleClass = '';

	/**
	 * Классы только для `lib-tree`. Если пусто — к дереву добавляется общий `styleClass`
	 * Всегда дополняется `w-full p-0!`.
	 */
	@Input() treeStyleClass = '';

	/** Классы для корня `ets-catalog-products` (список товаров). */
	@Input() catalogProductsStyleClass = '';

	/** Классы для frame `lib-pan-zoom` (зона схемы). */
	@Input() panZoomStyleClass = '';

	/** Итоговые классы для PrimeNG-tree внутри `lib-tree`. */
	resolvedLibTreeStyleClass(): string {
		const base = 'w-full p-0!';
		const specific = this.treeStyleClass?.trim() ?? '';
		if (specific) {
			return `${specific} ${base}`;
		}
		const global = this.styleClass?.trim() ?? '';
		return global ? `${global} ${base}` : base;
	}

	/** Опциональный callback при клике по узлу (для открытия в popup, когда (nodeClick) недоступен). */
	@Input() nodeClickCallback?: (nodeId: string | number | null) => void;

	/** При открытии в popup сюда приходит весь объект пропсов; достаём nodeClickCallback отсюда. */
	private nodeClickCallbackFromProps?: (nodeId: string | number | null) => void;
	@Input() set componentProps(v: CatalogTreeComponentProps | undefined) {
		this.nodeClickCallbackFromProps =
			typeof v?.nodeClickCallback === 'function' ? v.nodeClickCallback : undefined;
		if (typeof v?.styleClass === 'string') {
			this.styleClass = v.styleClass;
		}
		if (typeof v?.treeStyleClass === 'string') {
			this.treeStyleClass = v.treeStyleClass;
		}
		if (typeof v?.catalogProductsStyleClass === 'string') {
			this.catalogProductsStyleClass = v.catalogProductsStyleClass;
		}
		if (typeof v?.panZoomStyleClass === 'string') {
			this.panZoomStyleClass = v.panZoomStyleClass;
		}
	}

	@Output() nodeClick = new EventEmitter<string | number | null>();
	@Output() activeToggle = new EventEmitter<number>();
	@Output() menuToggle = new EventEmitter<number>();
	@Output() menuClose = new EventEmitter<void>();
	@ViewChild(PanZoomComponent) panZoom!: PanZoomComponent;
	@ViewChild('pzContainer') pzContainer!: ElementRef<HTMLElement>;
	@ViewChild('imgEl') imgEl!: ElementRef<HTMLImageElement>;
	@ViewChild(CatalogProductsComponent, { read: ElementRef })
	private catalogProductsRef?: ElementRef<HTMLElement>;
	readonly panzoomModel = signal<PanZoomModel>({
		zoomLevel: 0,
		isPanning: false,
		pan: { x: 0, y: 0 },
	});
	private readonly logger = inject(LoggerService);
	private readonly treeDataInput = signal<TreeNode[]>([]);
	private readonly catalogLevelsInput = signal<CatalogLevelOutput[]>([]);
	private readonly productsInput = signal<CatalogProductOutput[]>([]);
	private readonly panelSizesInput = signal<number[]>([25, 35, 40]);
	private readonly imageSrcInput = signal<string | null>(null);
	private readonly activeIdInput = signal<number | null>(null);
	private readonly menuOpenIdInput = signal<number | null>(null);
	private readonly stateOptionsInput = signal<{ label: string; value: string }[]>([]);
	private readonly stateValueSignal = signal<string | null>(null);

	@Input() analogueVisible = false;

	@Input()
	set treeData(value: TreeNode[] | null | undefined) {
		this.treeDataInput.set(Array.isArray(value) ? value : []);
	}

	@Input()
	set catalogLevels(value: CatalogLevelOutput[] | null | undefined) {
		this.catalogLevelsInput.set(Array.isArray(value) ? value : []);
	}

	@Input()
	set products(value: CatalogProductOutput[] | null | undefined) {
		this.productsInput.set(Array.isArray(value) ? value : []);
	}

	@Input()
	set panelSizes(value: number[] | null | undefined) {
		this.panelSizesInput.set(Array.isArray(value) && value.length > 0 ? value : [25, 35, 40]);
	}

	@Input()
	set imageSrc(value: string | null) {
		this.imageSrcInput.set(value ?? null);
	}

	@Input()
	set activeId(value: number | null) {
		this.activeIdInput.set(value ?? null);
	}

	@Input()
	set menuOpenId(value: number | null) {
		this.menuOpenIdInput.set(value ?? null);
	}

	@Input()
	set analogue(value: { label: string; value: string }[] | null | undefined) {
		this.stateOptionsInput.set(Array.isArray(value) ? value : []);
	}

	@Input()
	set stateValue(value: string | null) {
		this.stateValueSignal.set(value ?? null);
	}

	private readonly catalogFacade = inject(CatalogFacade);
	private readonly catalogProducts = inject(CatalogProductsStore);
	private readonly catalogLevelsFromStore = computed(() => this.catalogFacade.levels() ?? []);
	private readonly productsFromStore = computed(() => this.catalogProducts.products());

	private buildTree(levels: CatalogLevelOutput[]): TreeNode[] {
		if (!Array.isArray(levels) || levels.length === 0) {
			return [];
		}
		const byParent = new Map<number | null, CatalogLevelOutput[]>();
		const idSet = new Set<number>(levels.map(l => l.id as number));
		for (const item of levels) {
			const pid = (item.parentId as number | null) ?? null;
			let list = byParent.get(pid);
			if (!list) {
				list = [];
				byParent.set(pid, list);
			}
			list.push(item);
		}
		const toNode = (item: CatalogLevelOutput): TreeNode => ({
			key: String(item.id),
			label: item.name ?? '',
			data: item,
			leaf: item.hasChild === false || !byParent.get(item.id)?.length,
			children: (byParent.get(item.id) ?? []).map(toNode),
		});
		const roots = levels.filter(x => !x.parentId || !idSet.has(x.parentId as number));
		return roots.map(toNode);
	}

	public readonly effectiveCatalogLevels = computed(() => {
		const inputLevels = this.catalogLevelsInput();
		return inputLevels.length > 0 ? inputLevels : this.catalogLevelsFromStore();
	});

	public readonly effectiveProducts = computed(() => {
		const inputProducts = this.productsInput();
		return inputProducts.length > 0 ? inputProducts : this.productsFromStore();
	});

	/** Товары: по id одна запись, приоритет — с заполненным actionType; сортировка: купленные, пробитые, остальные */
	public readonly sortedProducts = computed(() => {
		const list = this.effectiveProducts();
		const byId = new Map<number, CatalogProductOutput>();
		for (const p of list) {
			const id = p?.id as number;
			if (id == null) continue;
			const cur = byId.get(id);
			const hasAction = normalizedActionType(p?.actionType) !== '';
			const curHasAction = cur ? normalizedActionType(cur.actionType) !== '' : false;
			if (!cur || (hasAction && !curHasAction)) {
				byId.set(id, p);
			}
		}
		const merged = Array.from(byId.values());
		const actionRank = (a: CatalogProductOutput) => {
			const x = normalizedActionType(a.actionType);
			return x === 'ORDER' ? 0 : x === 'HIT' ? 1 : 2;
		};
		return merged.sort((a, b) => actionRank(a) - actionRank(b));
	});

	public readonly effectiveTreeData = computed(() => {
		const inputTree = this.treeDataInput();
		return inputTree.length > 0 ? inputTree : this.buildTree(this.effectiveCatalogLevels());
	});

	public readonly panelSizesValue = computed(() => this.panelSizesInput());
	public readonly stateOptionsView = computed(() => this.stateOptionsInput());
	public readonly resolvedImageSrc = computed(() => this.imageSrcTree() ?? this.imageSrcInput());
	public readonly effectiveActiveId = computed(() => this.activeIdInput() ?? this.activeCardId());
	public readonly effectiveMenuId = computed(
		() => this.menuOpenIdInput() ?? this.menuOpenForId(),
	);
	public get boundStateValue(): string | null {
		return this.stateValueSignal();
	}
	public set boundStateValue(value: string | null) {
		this.stateValueSignal.set(value ?? null);
	}

	private readonly syncExternalActiveEffect = effect(() => {
		const external = this.activeIdInput();
		if (external === null || external === undefined) {
			return;
		}
		if (this.activeCardId() !== external) {
			this.activeCardId.set(external);
		}
	});

	private readonly syncExternalMenuEffect = effect(() => {
		const external = this.menuOpenIdInput();
		if (external === null || external === undefined) {
			return;
		}
		if (this.menuOpenForId() !== external) {
			this.menuOpenForId.set(external);
		}
	});

	private readonly ensureActiveFromProductsEffect = effect(() => {
		const current = this.activeCardId();
		const products = this.sortedProducts();
		if ((current ?? null) !== null || products.length === 0) {
			return;
		}
		const firstId = Number(products[0]?.id);
		if (Number.isFinite(firstId)) {
			this.activeCardId.set(firstId);
		}
	});

	zoomInView(): void {
		this.panZoom?.zoomIn('viewCenter');
	}

	zoomOutView(): void {
		this.panZoom?.zoomOut('viewCenter');
	}

	scalePerZoomLevel(): number {
		return 2.0;
	}
	neutralZoomLevel(): number {
		return 2;
	}

	/** Текущий масштаб картинки (для обратного масштаба точек) */
	public readonly currentZoomScale = computed(() => {
		const m = this.panzoomModel();
		const level = m?.zoomLevel ?? this.neutralZoomLevel();
		return Math.pow(this.scalePerZoomLevel(), level - this.neutralZoomLevel());
	});

	/** Геттеры для оверлея точек (не зависят от масштаба картинки) */
	getScale = (): number => this.panZoom?.getCurrentScale() ?? 1;
	getPan = (): { x: number; y: number } => this.panZoom?.getPan() ?? { x: 0, y: 0 };
	getContentWidth = (): number => this.panZoom?.getContentWidth() ?? 0;
	getContentHeight = (): number => this.panZoom?.getContentHeight() ?? 0;

	isFullscreen(): boolean {
		return !!document.fullscreenElement;
	}

	async toggleFullscreen(): Promise<void> {
		const el = this.pzContainer?.nativeElement;
		if (!el) return;
		try {
			if (!document.fullscreenElement) {
				await el.requestFullscreen();
			} else {
				await document.exitFullscreen();
			}
		} catch (err) {
			this.logger.error(
				'[CatalogTreeComponent.toggleFullscreen] Failed to toggle fullscreen',
				err,
			);
		}
	}

	// Активная карточка и открытое меню по id элемента
	public activeCardId = signal<number | null>(null);
	public menuOpenForId = signal<number | null>(null);

	public toggleActiveCard(id: number | string): void {
		const num = typeof id === 'string' ? Number(id) : id;
		if (!Number.isFinite(num)) return;
		this.activeCardId.set(this.activeCardId() === num ? null : (num as number));
	}

	public onStateValueChange(value: unknown): void {
		const productId =
			typeof value === 'string' && value.trim().length > 0 ? value.trim() : null;
		this.stateValueSignal.set(productId);
		if (!productId) {
			return;
		}
		this.catalogFacade.setTreeParams({ productId });
		this.catalogFacade.loadTree({ productId });
	}

	public onActiveToggle(id: number): void {
		if (!Number.isFinite(id)) return;
		this.activeCardId.set(id);
		this.activeToggle.emit(id);
	}

	public toggleMenu(id: number | string, event?: Event | null): void {
		if (event) event.stopPropagation();
		const num = typeof id === 'string' ? Number(id) : id;
		if (!Number.isFinite(num)) return;
		this.menuOpenForId.set(this.menuOpenForId() === num ? null : (num as number));
	}

	public closeMenu(event?: Event | null): void {
		if (event) event.stopPropagation();
		this.menuOpenForId.set(null);
	}

	// Локальный выбор изображения по клику на узле
	public imageSrcTree = signal<string | null>(null);
	public coordinatesImage = signal<
		Array<{
			placemarkX: number | null;
			placemarkY: number | null;
		}>
	>([]);
	public hoverCoords = signal<
		Array<{
			placemarkX: number | null;
			placemarkY: number | null;
		}>
	>([]);

	// Фикс размеров изображения по naturalWidth/naturalHeight, чтобы сплиттер не влиял на размер
	public imageNaturalWidth = signal<number | null>(null);
	public imageNaturalHeight = signal<number | null>(null);

	// Типы полезной нагрузки для обработчиков событий без использования any
	private static readonly EMPTY_STRING = '';

	private findNodeByKey(nodes: TreeNode[] | undefined, key: string): TreeNode | null {
		if (!nodes) return null;
		for (const n of nodes) {
			if (String(n.key) === String(key)) return n;
			const found = this.findNodeByKey(n.children as TreeNode[] | undefined, key);
			if (found) return found;
		}
		return null;
	}

	public handleNodeClick(payload: NodeClickPayload): void {
		const emitted: string | number | null =
			typeof payload === 'object'
				? ((payload as NodeWithKey).key ?? null)
				: ((payload as string | number | null) ?? null);
		const cb = this.nodeClickCallbackFromProps ?? this.nodeClickCallback;
		if (cb) cb(emitted);
		this.nodeClick.emit(emitted);

		// Активируем карточку товара по id узла, если он числовой
		const numericId = typeof emitted === 'string' ? Number(emitted) : emitted;
		if (Number.isFinite(numericId as number)) {
			this.activeCardId.set(numericId as number);
		}
		let path: string | null = null;
		if (payload && typeof payload === 'object') {
			path = (payload?.data as NodeDataWithImage | undefined)?.imagePath ?? null;
		} else {
			const key = String(payload ?? CatalogTreeComponent.EMPTY_STRING);
			const node = this.findNodeByKey(this.effectiveTreeData(), key);
			path = (node?.data as NodeDataWithImage | undefined)?.imagePath ?? null;
		}
		if (path) this.imageSrcTree.set(this.normalizeImagePath(path));
	}

	public onImageLoad(ev: Event): void {
		const img = ev.target as HTMLImageElement;
		if (!img) return;
		this.imageNaturalWidth.set(img.naturalWidth || img.width || null);
		this.imageNaturalHeight.set(img.naturalHeight || img.height || null);
		// После определения натуральных размеров — вписать и отцентрировать
		this.resetToCenter();
	}

	public resetToCenter(): void {
		const img = this.imgEl?.nativeElement;
		if (!img) {
			this.logger.warn('[CatalogTree] resetToCenter: imgEl not found');
			return;
		}
		const width = img.naturalWidth || img.width;
		const height = img.naturalHeight || img.height;
		if (!width || !height) {
			this.logger.warn('[CatalogTree] resetToCenter: image has no size');
			return;
		}

		// Зум до вписывания по текущему viewport сплиттера
		this.panZoom.zoomToFit({ x: 0, y: 0, width, height });
		// И сразу центрируем визуально по окну
		this.panZoom.centerContent();
	}

	private normalizeImagePath(path: string): string {
		// Убираем случайные пробелы/переводы строки, которые ломают URL
		const trimmed = path?.trim() ?? '';

		// Добавляем префикс ресурса изображений
		// Собираем URL из переменной окружения
		const base = environment.apiUrlImages?.replace(/\/$/, '') ?? '';
		// Гарантируем ведущий слеш у относительного пути
		const normalized = '/' + trimmed.replace(/^\/+/, '');

		// TODO: Поправить путь в GraphQL запросе
		return `${base}/media/images/catalogs${normalized}`;
	}

	public handleProductClick(payload: ProductClickPayload): void {
		const next = {
			placemarkX: (payload?.placemarkX as number | null) ?? null,
			placemarkY: (payload?.placemarkY as number | null) ?? null,
		};
		this.coordinatesImage.set([next]);
	}

	public handleProductHover(payload: ProductClickPayload): void {
		const next = {
			placemarkX: (payload?.placemarkX as number | null) ?? null,
			placemarkY: (payload?.placemarkY as number | null) ?? null,
		};
		this.hoverCoords.set([next]);
	}

	/** Клик по точке на схеме: выделить продукт и прокрутить список к нему (якорный переход) */
	public onDiagramDotClick(product: {
		id?: number | string | null;
		placemarkX?: number | null;
		placemarkY?: number | null;
	}): void {
		if (product?.id != null) {
			const id = Number(product.id);
			if (Number.isFinite(id)) {
				this.activeCardId.set(id);
				this.coordinatesImage.set([
					{
						placemarkX: product.placemarkX ?? null,
						placemarkY: product.placemarkY ?? null,
					},
				]);
			}
		}
		const productId = product?.id != null ? String(product.id) : '';
		if (!productId) return;
		const host = this.catalogProductsRef?.nativeElement;
		// Скролл на следующем тике, чтобы DOM успел обновиться (activeCardId и data-product-id)
		setTimeout(() => this.scrollToProductElement(host, productId), 0);
	}

	private scrollToProductElement(host: HTMLElement | undefined, productId: string): void {
		if (!host) return;
		const el = host.querySelector<HTMLElement>(`[data-product-id="${productId}"]`);
		if (!el) return;
		let container: HTMLElement | null = host.parentElement;
		while (container) {
			const overflow = window.getComputedStyle(container).overflowY;
			if (overflow === 'auto' || overflow === 'scroll' || overflow === 'overlay') break;
			container = container.parentElement;
		}
		if (!container || container.scrollHeight <= container.clientHeight) {
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			return;
		}
		const duration = 200;
		const start = performance.now();
		const startScroll = container.scrollTop;
		const elRect = el.getBoundingClientRect();
		const contRect = container.getBoundingClientRect();
		const distance = elRect.top + elRect.height / 2 - (contRect.top + contRect.height / 2);
		const scrollContainer = container;
		const step = (now: number): void => {
			const t = Math.min((now - start) / duration, 1);
			const ease = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
			scrollContainer.scrollTop = startScroll + distance * ease;
			if (t < 1) requestAnimationFrame(step);
		};
		requestAnimationFrame(step);
	}
}
