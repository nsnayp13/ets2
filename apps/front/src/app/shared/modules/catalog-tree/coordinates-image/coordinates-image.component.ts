import {
	AfterViewInit,
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	EventEmitter,
	inject,
	Input,
	NgZone,
	OnChanges,
	OnDestroy,
	Output,
	SimpleChanges,
} from '@angular/core';
import { NgClass, NgForOf } from '@angular/common';

export interface Point2D {
	x: number;
	y: number;
}

@Component({
	selector: 'ets-coordinates-image',
	standalone: true,
	imports: [NgForOf, NgClass],
	templateUrl: './coordinates-image.component.html',
	styleUrls: ['./coordinates-image.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoordinatesImageComponent implements OnChanges, AfterViewInit, OnDestroy {
	@Input() coordinates: Array<{
		placemarkHeight?: number | null;
		placemarkWidth?: number | null;
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];

	// Включить эффект подсветки при наведении извне
	@Input() hover = true;

	// Все продукты для отрисовки точек (цвет по actionType: куплен=зелёный, пробит=синий, иначе серый; активный подсвечивается красным через coordinates)
	@Input() products: Array<{
		id?: number | string | null;
		actionType?: 'ORDER' | 'HIT' | null;
		placemarkHeight?: number | null;
		placemarkWidth?: number | null;
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];

	// Активный продукт — чтобы подсветить соответствующую точку (фон)
	@Input() activeId: number | string | null = null;

	/** Масштаб картинки (используется только когда overlayMode = false) */
	@Input() zoomScale = 1;

	/** Оверлей: точки вне pan-zoom, фикс. 10px, не зависят от масштаба картинки */
	@Input() overlayMode = false;

	/** Геттеры для оверлея (координаты в px viewport) */
	@Input() getScale: (() => number) | null = null;
	@Input() getPan: (() => { x: number; y: number }) | null = null;
	@Input() getContentWidth: (() => number) | null = null;
	@Input() getContentHeight: (() => number) | null = null;
	/** Размеры контента (картинки), если pan-zoom ещё не отдал их — чтобы точки не сходились в одну */
	@Input() contentWidthFallback = 0;
	@Input() contentHeightFallback = 0;

	// Координаты наведения (подсветка бледно-розовым), без фиксации активного
	@Input() hoverCoordinates: Array<{
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];

	@Output() productClick = new EventEmitter<(typeof this.products)[number]>();

	/** Позиции в px viewport для оверлея (обновляются в RAF) */
	productPositions: Point2D[] = [];
	coordinatePositions: Point2D[] = [];
	hoverPositions: Point2D[] = [];

	currentScale = 1;
	private rafId: number | null = null;

	private readonly cdr = inject(ChangeDetectorRef);
	private readonly ngZone = inject(NgZone);

	private toViewportPx(placemarkX: number, placemarkY: number): Point2D {
		const scale = this.getScale?.() ?? 1;
		const pan = this.getPan?.() ?? { x: 0, y: 0 };
		const w = (this.getContentWidth?.() ?? 0) || this.contentWidthFallback || 1;
		const h = (this.getContentHeight?.() ?? 0) || this.contentHeightFallback || 1;
		return {
			x: Math.round((placemarkX / 100) * w * scale + pan.x),
			y: Math.round((placemarkY / 100) * h * scale + pan.y),
		};
	}

	/** Режим «внутри pan-zoom» с известными размерами — позиции в px, точки не сходятся в одну */
	get useInnerPx(): boolean {
		return !this.overlayMode && this.contentWidthFallback > 0 && this.contentHeightFallback > 0;
	}

	private placemarkToPx(placemarkX: number, placemarkY: number, w: number, h: number): Point2D {
		return {
			x: Math.round((placemarkX / 100) * w),
			y: Math.round((placemarkY / 100) * h),
		};
	}

	private updateInnerPositions(): void {
		if (!this.useInnerPx) return;
		const w = this.contentWidthFallback;
		const h = this.contentHeightFallback;
		this.productPositions = this.products.map(p =>
			this.placemarkToPx(Number(p.placemarkX ?? 0), Number(p.placemarkY ?? 0), w, h),
		);
		this.coordinatePositions = this.coordinates.map(c =>
			this.placemarkToPx(Number(c.placemarkX ?? 0), Number(c.placemarkY ?? 0), w, h),
		);
		this.hoverPositions = this.hoverCoordinates.map(hc =>
			this.placemarkToPx(Number(hc.placemarkX ?? 0), Number(hc.placemarkY ?? 0), w, h),
		);
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (!this.overlayMode) {
			if (
				changes['contentWidthFallback'] ||
				changes['contentHeightFallback'] ||
				changes['products'] ||
				changes['coordinates'] ||
				changes['hoverCoordinates']
			) {
				this.updateInnerPositions();
				this.cdr.markForCheck();
			}
		}
	}

	ngAfterViewInit(): void {
		this.updateInnerPositions();
		const tick = (): void => {
			if (
				this.overlayMode &&
				this.getScale &&
				this.getPan &&
				this.getContentWidth &&
				this.getContentHeight
			) {
				this.productPositions = this.products.map(p =>
					this.toViewportPx(Number(p.placemarkX ?? 0), Number(p.placemarkY ?? 0)),
				);
				this.coordinatePositions = this.coordinates.map(c =>
					this.toViewportPx(Number(c.placemarkX ?? 0), Number(c.placemarkY ?? 0)),
				);
				this.hoverPositions = this.hoverCoordinates.map(hc =>
					this.toViewportPx(Number(hc.placemarkX ?? 0), Number(hc.placemarkY ?? 0)),
				);
				this.cdr.markForCheck();
			} else if (this.getScale) {
				// Точки внутри pan-zoom: каждый кадр читаем scale из DOM и запускаем CD — иначе при зуме точки «плывут»
				const s = this.getScale();
				this.currentScale = s > 0 ? s : 1;
				this.ngZone.run(() => this.cdr.markForCheck());
			} else {
				const s = this.zoomScale && this.zoomScale > 0 ? this.zoomScale : 1;
				if (s !== this.currentScale) {
					this.currentScale = s;
					this.cdr.markForCheck();
				}
			}
			this.rafId = requestAnimationFrame(tick);
		};
		this.rafId = requestAnimationFrame(tick);
	}

	ngOnDestroy(): void {
		if (this.rafId != null) {
			cancelAnimationFrame(this.rafId);
			this.rafId = null;
		}
	}

	/** Центрирование и масштаб; translateZ(0) — отдельный слой для чёткого рендера при зуме */
	dotTransform(): string {
		if (this.overlayMode) return 'translate(-50%, -50%) translateZ(0)';
		const s = this.currentScale > 0 ? this.currentScale : 1;
		return `translate(-50%, -50%) scale(${1 / s}) translateZ(0)`;
	}

	/** trackBy для *ngFor продуктов (по id или индексу) */
	trackByProduct(_index: number, p: (typeof this.products)[number]): number | string | null {
		return p?.id ?? _index;
	}

	/** trackBy для *ngFor координат и hover */
	trackByIndex(_index: number): number {
		return _index;
	}

	/** Нормализует actionType (регистр, пробелы, объект с value) для сравнения. */
	private static normalizeActionType(value: unknown): string {
		if (value == null) return '';
		if (typeof value === 'string') return value.trim().toUpperCase();
		if (typeof value === 'object' && value !== null && 'value' in value) {
			return String((value as { value?: unknown }).value ?? '')
				.trim()
				.toUpperCase();
		}
		return String(value).trim().toUpperCase();
	}

	/** Класс точки по статусу: куплен (зелёный), пробит (синий), активный (красный), иначе серый */
	getDotClass(p: (typeof this.products)[number]): string {
		const id = p?.id != null ? Number(p.id) : null;
		if (this.activeId != null && id !== null && id === Number(this.activeId)) {
			return 'dot--active';
		}
		const actionType = CoordinatesImageComponent.normalizeActionType(p?.actionType);
		if (actionType === 'ORDER') return 'dot--order';
		if (actionType === 'HIT') return 'dot--hit';
		return 'dot--default';
	}
}
