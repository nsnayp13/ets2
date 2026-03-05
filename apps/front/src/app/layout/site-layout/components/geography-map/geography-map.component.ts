import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	Input,
	OnChanges,
	OnDestroy,
	PLATFORM_ID,
	SimpleChanges,
	ViewChild,
	inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

interface YandexMap {
	geoObjects: { add: (obj: unknown) => void };
	setCenter: (center: number[], zoom?: number) => void;
	setBounds: (bounds: number[][], options?: { checkZoomRange?: boolean }) => void;
	destroy: () => void;
}
interface YandexPlacemark {
	geometry: { getCoordinates: () => number[] };
}
interface YandexMaps {
	Map: new (
		element: HTMLElement,
		state: { center: number[]; zoom: number; controls?: string[] },
	) => YandexMap;
	Placemark: new (
		coords: number[],
		properties: { hintContent?: string },
		options?: { preset?: string },
	) => YandexPlacemark;
	ready: (cb: () => void) => void;
}

/** Координаты городов ETS Group */
const CITY_COORDS: Record<string, [number, number]> = {
	Москва: [55.7558, 37.6173],
	'Санкт-Петербург': [59.9343, 30.3351],
	Красноярск: [56.0153, 92.8932],
	Новосибирск: [55.0084, 82.9357],
	Екатеринбург: [56.8389, 60.6057],
	Казань: [55.8304, 49.0661],
	Краснодар: [45.0355, 38.9753],
	'Ростов-на-Дону': [47.2357, 39.7015],
	Челябинск: [55.1644, 61.4368],
	Самара: [53.1959, 50.1002],
	Хабаровск: [48.4827, 135.0838],
};

@Component({
	selector: 'ets-geography-map',
	standalone: true,
	template: `<div #mapContainer class="geography-map"></div>`,
	styles: [
		`
			:host {
				display: block;
				position: relative;
				width: 100%;
				height: 420px;
				overflow: hidden;
				border-radius: 0.75rem;
			}
			.geography-map {
				position: absolute;
				inset: 0;
				width: 100%;
				height: 100%;
				background: #1a1e24;
			}
			/* filter на тайлы карты — ::ng-deep для проникновения в динамический DOM ymaps */
			:host ::ng-deep .geography-map img[src*='maps.yandex.net'],
			:host ::ng-deep .geography-map img[src*='core-renderer-tiles'],
			:host ::ng-deep .geography-map canvas {
				filter: grayscale(100%) brightness(0.85) contrast(1.15);
			}
			/* Чёрно-красный оверлей поверх карты */
			
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeographyMapComponent implements AfterViewInit, OnChanges, OnDestroy {
	@ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;

	@Input() cities: string[] = [];

	private readonly platformId = inject(PLATFORM_ID);
	private readonly isBrowser = isPlatformBrowser(this.platformId);
	private readonly YANDEX_API_KEY = '29537297-6b05-4cad-b0d8-cb5a85457170';

	private ymaps: YandexMaps | null = null;
	private map: YandexMap | null = null;
	private viewInitialized = false;

	ngAfterViewInit(): void {
		this.viewInitialized = true;
		if (this.isBrowser && this.cities.length > 0) {
			this.loadYandexMaps();
		}
	}

	ngOnChanges(changes: SimpleChanges): void {
		if (!changes['cities'] || !this.viewInitialized || !this.isBrowser) return;
		const prev = (changes['cities'].previousValue as string[])?.length ?? 0;
		const curr = this.cities.length;
		if (curr > 0 && prev !== curr) {
			if (this.map) {
				this.map.destroy();
				this.map = null;
			}
			this.loadYandexMaps();
		}
	}

	ngOnDestroy(): void {
		if (this.map) {
			this.map.destroy();
			this.map = null;
		}
	}

	private loadYandexMaps(): void {
		const win = window as Window & { ymaps?: YandexMaps };
		if (win.ymaps) {
			win.ymaps.ready(() => {
				this.ymaps = win.ymaps || null;
				this.initMap();
			});
			return;
		}
		const script = document.createElement('script');
		script.src = `https://api-maps.yandex.ru/2.1/?apikey=${this.YANDEX_API_KEY}&lang=ru_RU`;
		script.async = true;
		script.onload = () => {
			const w = window as Window & { ymaps?: YandexMaps };
			if (w.ymaps) {
				w.ymaps.ready(() => {
					this.ymaps = w.ymaps || null;
					this.initMap();
				});
			}
		};
		document.head.appendChild(script);
	}

	private initMap(): void {
		if (!this.ymaps || !this.mapContainer?.nativeElement) return;

		this.map = new this.ymaps.Map(this.mapContainer.nativeElement, {
			center: [55.75, 65],
			zoom: 4,
			controls: ['zoomControl', 'fullscreenControl'],
		});

		const coordsList: number[][] = [];
		for (const city of this.cities) {
			const coords = CITY_COORDS[city];
			if (!coords) continue;

			const placemark = new this.ymaps.Placemark(
				coords,
				{ hintContent: city },
				{ preset: 'islands#redCircleDotIcon' },
			);
			this.map!.geoObjects.add(placemark);
			coordsList.push(coords);
		}

		if (coordsList.length > 1) {
			const lats = coordsList.map((c) => c[0]);
			const lons = coordsList.map((c) => c[1]);
			this.map!.setBounds(
				[
					[Math.min(...lats), Math.min(...lons)],
					[Math.max(...lats), Math.max(...lons)],
				],
				{ checkZoomRange: true },
			);
		} else if (coordsList.length === 1) {
			this.map!.setCenter(coordsList[0], 10);
		}
	}
}
