import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	Input,
	OnDestroy,
	PLATFORM_ID,
	ViewChild,
	inject,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';

/** Минимальные типы для Яндекс.Карт (api-maps.yandex.ru) + Clusterer. */
interface YandexMap {
	geoObjects: { add: (obj: unknown) => void; remove: (obj: unknown) => void; removeAll: () => void };
	setCenter: (center: number[], zoom?: number) => void;
	setBounds: (bounds: number[][], options?: { checkZoomRange?: boolean }) => void;
	destroy: () => void;
}
interface YandexPlacemark {
	geometry: { getCoordinates: () => number[] };
}
interface YandexClusterer {
	add: (objects: unknown | unknown[]) => YandexClusterer;
	removeAll: () => YandexClusterer;
	getBounds: () => number[][] | null;
}
interface YandexMaps {
	Map: new (element: HTMLElement, state: { center: number[]; zoom: number; controls?: string[] }) => YandexMap;
	Placemark: new (coords: number[], properties: { hintContent?: string; balloonContent?: string; clusterCaption?: string }, options?: object) => YandexPlacemark;
	Clusterer?: new (options?: { gridSize?: number; clusterDisableClickZoom?: boolean }) => YandexClusterer;
	ready: (cb: () => void) => void;
	load?: (modules: string[]) => Promise<unknown>;
}

@Component({
	selector: 'app-clients-map',
	standalone: true,
	imports: [CommonModule],
	template: `<div #mapContainer class="clients-map-container"></div>`,
	styles: [
		`
			:host {
				display: block;
				position: relative;
				width: 100%;
				max-width: 100%;
				height: 100%;
				min-height: 500px;
				box-sizing: border-box;
			}
			.clients-map-container {
				position: absolute;
				inset: 0;
				width: 100%;
				max-width: 100%;
				height: 100%;
				min-height: 500px;
				background: #e8e8e8;
				box-sizing: border-box;
			}
		`,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientsMapComponent implements AfterViewInit, OnDestroy {
	@ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;

	/** Строки из report/client-list2 (должны содержать geo и company_name). */
	@Input() set clientData(value: Record<string, unknown>[] | null) {
		this._clientData = value ?? [];
		this.updateMarkers();
	}

	private _clientData: Record<string, unknown>[] = [];
	private readonly platformId = inject(PLATFORM_ID) as object;
	private readonly isBrowser = isPlatformBrowser(this.platformId);
	private readonly YANDEX_API_KEY = '29537297-6b05-4cad-b0d8-cb5a85457170';

	private ymaps: YandexMaps | null = null;
	private map: YandexMap | null = null;
	private clusterer: YandexClusterer | null = null;
	private placemarks: YandexPlacemark[] = [];

	ngAfterViewInit(): void {
		if (this.isBrowser) {
			this.loadYandexMaps();
		}
	}

	ngOnDestroy(): void {
		if (this.clusterer && this.map) {
			this.map.geoObjects.removeAll();
		}
		this.clusterer = null;
		this.placemarks = [];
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
				this.initMapWithClusterer();
			});
			return;
		}
		const script = document.createElement('script');
		script.src = `https://api-maps.yandex.ru/2.1/?apikey=${this.YANDEX_API_KEY}&lang=ru_RU&load=package.clusters`;
		script.async = true;
		script.onload = () => {
			const w = window as Window & { ymaps?: YandexMaps };
			if (w.ymaps) {
				w.ymaps.ready(() => {
					this.ymaps = w.ymaps || null;
					this.initMapWithClusterer();
				});
			}
		};
		document.head.appendChild(script);
	}

	/** Инициализация карты и кластеризатора (подгрузка package.clusters при необходимости). */
	private initMapWithClusterer(): void {
		if (!this.mapContainer?.nativeElement || !this.ymaps) return;
		const tryInit = (): void => {
			this.initMap();
			this.updateMarkers();
		};
		if (this.ymaps.load && typeof (this.ymaps as YandexMaps & { Clusterer?: unknown }).Clusterer !== 'function') {
			this.ymaps.load(['package.clusters']).then(tryInit).catch(tryInit);
		} else {
			tryInit();
		}
	}

	private initMap(): void {
		if (!this.ymaps || !this.mapContainer?.nativeElement || this.map) return;
		this.map = new this.ymaps.Map(this.mapContainer.nativeElement, {
			center: [55.7558, 37.6173],
			zoom: 5,
			controls: ['zoomControl', 'fullscreenControl', 'typeSelector'],
		});
		// Кластеризатор меток (как в старом проекте)
		const ym = this.ymaps as YandexMaps & { Clusterer?: new (o?: object) => YandexClusterer };
		if (typeof ym.Clusterer === 'function') {
			this.clusterer = new ym.Clusterer({ gridSize: 64 });
			this.map.geoObjects.add(this.clusterer);
		}
	}

	/** Парсит поле geo: "lat lon" или "lat1 lon1,lat2 lon2". Возвращает первую пару [lat, lon] или null. */
	private parseGeo(geo: unknown): [number, number] | null {
		if (geo == null || typeof geo !== 'string') return null;
		const first = geo.split(',')[0]?.trim();
		if (!first) return null;
		const parts = first.split(/\s+/);
		if (parts.length < 2) return null;
		const lat = Number.parseFloat(parts[0]);
		const lon = Number.parseFloat(parts[1]);
		if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
		if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
		return [lat, lon];
	}

	private updateMarkers(): void {
		if (!this.map || !this.ymaps) return;

		const coordsList: number[][] = [];
		if (this.clusterer) {
			this.clusterer.removeAll();
		} else {
			this.map.geoObjects.removeAll();
		}
		this.placemarks = [];

		for (const row of this._clientData) {
			const coords = this.parseGeo(row['geo']);
			if (!coords) continue;
			const name = row['company_name'] != null ? String(row['company_name']) : '';
			const placemark = new this.ymaps.Placemark(
				coords,
				{
					hintContent: name || 'Клиент',
					balloonContent: name || '',
					clusterCaption: name || 'Клиент',
				},
				{ preset: 'islands#blueCircleDotIcon' },
			);
			if (this.clusterer) {
				this.clusterer.add(placemark);
			} else {
				this.map.geoObjects.add(placemark);
			}
			this.placemarks.push(placemark);
			coordsList.push(coords);
		}

		if (coordsList.length === 1) {
			this.map.setCenter(coordsList[0], 12);
		} else if (coordsList.length > 1) {
			if (this.clusterer) {
				const bounds = this.clusterer.getBounds();
				if (bounds && bounds.length >= 2) {
					this.map.setBounds(bounds, { checkZoomRange: true });
				} else {
					this.fitBounds(coordsList);
				}
			} else {
				this.fitBounds(coordsList);
			}
		}
	}

	private fitBounds(coordsList: number[][]): void {
		if (!this.map || coordsList.length === 0) return;
		const lats = coordsList.map(c => c[0]);
		const lons = coordsList.map(c => c[1]);
		this.map.setBounds(
			[
				[Math.min(...lats), Math.min(...lons)],
				[Math.max(...lats), Math.max(...lons)],
			] as unknown as number[][],
			{ checkZoomRange: true },
		);
	}
}
