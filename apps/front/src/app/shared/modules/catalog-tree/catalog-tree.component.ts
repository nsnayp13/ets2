import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	EventEmitter,
	Input,
	OnChanges,
	Output,
	signal,
	SimpleChanges,
	ViewChild,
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

// Strong types for event payloads (avoid any)
type NodeDataWithImage = { imagePath?: string | null };
type NodeWithKey = { key?: string | number; data?: NodeDataWithImage };
type NodeClickPayload = string | number | null | undefined | NodeWithKey;
type ProductClickPayload = { placemarkX?: number | null; placemarkY?: number | null };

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
	styleUrl: './catalog-tree.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CatalogTreeComponent implements OnChanges {
	@Input() treeData: TreeNode[] = [];
	@Input() catalogLevels: CatalogLevelOutput[] = [];
	@Input() products: CatalogProductOutput[] = [];
	@Input() panelSizes: number[] = [25, 35, 40];
	@Input() imageSrc: string | null = null;
	@Input() activeId: number | null = null;
	@Input() menuOpenId: number | null = null;
	@Input() stateOptions: { label: string; value: string }[] = [];
	@Input() stateValue: string | null = null;

	@Output() nodeClick = new EventEmitter<string | number | null>();
	@Output() activeToggle = new EventEmitter<number>();
	@Output() menuToggle = new EventEmitter<number>();
	@Output() menuClose = new EventEmitter<void>();
	@ViewChild(PanZoomComponent) panZoom!: PanZoomComponent;
	@ViewChild('pzContainer') pzContainer!: ElementRef<HTMLElement>;
	@ViewChild('imgEl') imgEl!: ElementRef<HTMLImageElement>;
	readonly panzoomModel = signal<PanZoomModel>({
		zoomLevel: 0,
		isPanning: false,
		pan: { x: 0, y: 0 },
	});

	constructor(
		private readonly logger: LoggerService,
		private readonly catalogFacade: CatalogFacade,
	) {}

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
		const productId = typeof value === 'string' && value.trim().length > 0 ? value : '123123';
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
			const node = this.findNodeByKey(this.treeData, key);
			path = (node?.data as NodeDataWithImage | undefined)?.imagePath ?? null;
		}
		if (path) this.imageSrcTree.set(this.normalizeImagePath(path));
	}

	ngOnChanges(changes: SimpleChanges): void {
		if ('products' in changes) {
			// Если актив не выбран, выставим первый товар
			if (
				(this.activeCardId() ?? null) === null &&
				Array.isArray(this.products) &&
				this.products.length > 0
			) {
				const firstId = Number(this.products[0]?.id);
				if (Number.isFinite(firstId)) {
					this.activeCardId.set(firstId);
				}
			}
		}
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
}
