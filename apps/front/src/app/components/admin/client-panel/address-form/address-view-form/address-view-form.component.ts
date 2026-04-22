import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	computed,
	effect,
	ElementRef,
	inject,
	input,
	OnDestroy,
	OnInit,
	PLATFORM_ID,
	signal,
	ViewChild,
} from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AutoCompleteModule, AutoCompleteSelectEvent } from 'primeng/autocomplete';
import { InputTextModule } from 'primeng/inputtext';
import { CardModule } from 'primeng/card';
import { ScrollPanel } from 'primeng/scrollpanel';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
import { Apollo } from 'apollo-angular';
import { LoggerService } from '../../../../../core/services/logger.service';
import type { AddressOutput, AddressUpdateInput } from '@common/back-gql/graphql';
import {
	GET_ADDRESS,
	type GetAddressResponse,
	UPDATE_ADDRESS,
	type UpdateAddressResponse,
} from '../address-form.graphql';
import { resetInlineEditState } from '../../shared/inline-edit-state.helper';
import { NotificationToastService } from '@shared/services/notification-toast.service';

const RUSSIAN_REGIONS = [
	'Алтайский край',
	'Амурская область',
	'Архангельская область',
	'Астраханская область',
	'Белгородская область',
	'Брянская область',
	'Владимирская область',
	'Волгоградская область',
	'Вологодская область',
	'Воронежская область',
	'Москва',
	'Еврейская автономная область',
	'Забайкальский край',
	'Ивановская область',
	'Иркутская область',
	'Кабардино-Балкарская Республика',
	'Калининградская область',
	'Калужская область',
	'Камчатский край',
	'Карачаево-Черкесская Республика',
	'Кемеровская область',
	'Кировская область',
	'Костромская область',
	'Краснодарский край',
	'Красноярский край',
	'Курганская область',
	'Курская область',
	'Ленинградская область',
	'Липецкая область',
	'Магаданская область',
	'Московская область',
	'Мурманская область',
	'Ненецкий автономный округ',
	'Нижегородская область',
	'Новгородская область',
	'Новосибирская область',
	'Омская область',
	'Оренбургская область',
	'Орловская область',
	'Пензенская область',
	'Пермский край',
	'Приморский край',
	'Псковская область',
	'Республика Адыгея (Адыгея)',
	'Республика Алтай',
	'Республика Башкортостан',
	'Республика Бурятия',
	'Республика Дагестан',
	'Республика Ингушетия',
	'Республика Калмыкия',
	'Республика Карелия',
	'Республика Коми',
	'Республика Крым',
	'Республика Марий Эл',
	'Республика Мордовия',
	'Республика Саха (Якутия)',
	'Республика Северная Осетия — Алания',
	'Республика Татарстан (Татарстан)',
	'Республика Тыва',
	'Республика Хакасия',
	'Ростовская область',
	'Рязанская область',
	'Самарская область',
	'Санкт-Петербург',
	'Саратовская область',
	'Сахалинская область',
	'Свердловская область',
	'Севастополь',
	'Смоленская область',
	'Ставропольский край',
	'Тамбовская область',
	'Тверская область',
	'Томская область',
	'Тульская область',
	'Тюменская область',
	'Удмуртская Республика',
	'Ульяновская область',
	'Хабаровский край',
	'Ханты-Мансийский автономный округ — Югра',
	'Челябинская область',
	'Чеченская Республика',
	'Чувашская Республика — Чувашия',
	'Чукотский автономный округ',
	'Ямало-Ненецкий автономный округ',
	'Ярославская область',
];

interface City {
	name: string;
	lat: number;
	lon: number;
}

interface AddressFormSnapshot {
	addressCustom: string;
	addressInput: string;
	addressString: string;
	cityName: string;
	cityInputText: string;
	region: string;
	country: string;
	street: string;
	cityArea: string;
	settlement: string;
	house: string;
	flat: string;
	postalCode: string;
	geoLat: string;
	geoLon: string;
}

// Типы для Yandex Maps API
interface YandexMaps {
	ready: (callback: () => void) => void;
	Map: new (container: HTMLElement, options: MapOptions) => YandexMap;
	Placemark: new (
		coords: [number, number],
		properties?: Record<string, unknown>,
		options?: PlacemarkOptions,
	) => YandexPlacemark;
	geocode: (coords: [number, number]) => Promise<YandexGeocodeResult>;
}

interface MapOptions {
	center: [number, number];
	zoom: number;
	controls: string[];
}

interface YandexMap {
	events: YandexEventManager;
	geoObjects: YandexGeoObjectCollection;
	setCenter: (coords: [number, number]) => void;
	destroy: () => void;
}

interface YandexEventManager {
	add: (event: string, handler: (e: YandexEvent) => void) => void;
}

interface YandexEvent {
	get: (key: string) => unknown;
}

interface YandexGeoObjectCollection {
	add: (object: YandexPlacemark) => void;
	remove: (object: YandexPlacemark) => void;
	get: (index: number) => YandexGeoObject;
}

interface YandexPlacemark {
	events: YandexEventManager;
	properties: YandexProperties;
	geometry: {
		getCoordinates: () => [number, number];
	};
}

interface YandexProperties {
	get: (key: string) => unknown;
	set: (properties: Record<string, unknown>) => void;
}

interface YandexGeoObject {
	getAddressLine: () => string;
	getLocalities: () => string[];
	getAdministrativeAreas: () => string[];
	getLocality: () => string | null;
	properties: YandexProperties;
}

interface YandexGeocodeResult {
	geoObjects: YandexGeoObjectCollection;
}

interface PlacemarkOptions {
	preset?: string;
	draggable?: boolean;
}

interface YandexSuggestResponse {
	results?: Array<{
		title?: { text?: string };
		subtitle?: { text?: string };
		text?: string;
	}>;
}

interface YandexGeocoderResponse {
	response?: {
		GeoObjectCollection?: {
			featureMember?: Array<{
				GeoObject?: {
					Point?: { pos?: string };
					metaDataProperty?: {
						GeocoderMetaData?: {
							text?: string;
						};
					};
					name?: string;
				};
			}>;
		};
	};
}

interface AddressComponent {
	kind: string;
	name: string;
}

interface GeocoderMetaData {
	GeocoderMetaData?: {
		AddressDetails?: {
			Country?: {
				CountryName?: string;
				AdministrativeArea?: {
					AdministrativeAreaName?: string;
					Locality?: {
						AdministrativeArea?: {
							AdministrativeAreaName?: string;
						};
					};
				};
			};
		};
		Address?: {
			Components?: AddressComponent[];
		};
	};
}

@Component({
	selector: 'ets-address-view-form',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		AutoCompleteModule,
		InputTextModule,
		CardModule,
		ScrollPanel,
		TextComponent,
		ButtonComponent,
		FormActionsComponent,
		SelectModule,
		ButtonModule,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
	],
	templateUrl: './address-view-form.component.html',
	styleUrl: './address-view-form.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressViewFormComponent implements OnInit, AfterViewInit, OnDestroy {
	readonly componentProps = input<{ id?: number } | undefined>(undefined);
	readonly isEditMode = input<boolean>(false);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);

	@ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;

	protected readonly addressInput = signal<string>('');
	protected readonly addressCustom = signal<string>('');
	protected readonly addressStringSignal = signal<string>('');
	protected readonly selectedCityAutocomplete = signal<City | null>(null);
	protected readonly selectedCitySelect = signal<City | null>(null);
	protected readonly cityInputText = signal<string>('');
	protected readonly selectedRegion = signal<string>('');
	protected readonly filteredCities = signal<City[]>([]);
	protected readonly mapInitialized = signal(false);
	protected readonly isSaving = signal(false);
	protected readonly fieldEditModes = signal<Record<string, boolean>>({});
	protected readonly initialSnapshot = signal<AddressFormSnapshot | null>(null);
	private originalValues: Record<string, string> = {};

	// Дополнительные поля из геокодера
	protected readonly street = signal<string>('');
	protected readonly country = signal<string>('');
	protected readonly cityArea = signal<string>('');
	protected readonly settlement = signal<string>('');
	protected readonly house = signal<string>('');
	protected readonly flat = signal<string>('');
	protected readonly postalCode = signal<string>('');
	protected readonly currentCoords = signal<{ lat: number; lon: number } | null>(null);

	// Преобразуем массив строк регионов в массив объектов для p-select
	protected readonly regionOptions = computed(() => {
		return this.regions.map(region => ({ label: region, value: region }));
	});

	private ymaps: YandexMaps | null = null;
	private map: YandexMap | null = null;
	private placemark: YandexPlacemark | null = null;
	private readonly YANDEX_SUGGEST_API_KEY = '29537297-6b05-4cad-b0d8-cb5a85457170';
	private readonly YANDEX_GEOCODER_API_KEY = 'f667fbfe-201b-4bd9-937b-0950f04ba746';

	private readonly apollo = inject(Apollo);
	private readonly logger = inject(LoggerService);
	private readonly notificationToastService = inject(NotificationToastService);

	protected readonly regions: string[] = RUSSIAN_REGIONS;

	protected readonly hasUnsavedChanges = computed(() => {
		const initial = this.initialSnapshot();
		if (!initial) {
			return false;
		}
		return !this.areSnapshotsEqual(initial, this.buildCurrentSnapshot());
	});

	// Следим за изменениями componentProps и перезагружаем адрес при изменении id
	private readonly componentPropsEffect = effect(() => {
		const props = this.componentProps();
		if (props?.id) {
			// Загружаем адрес при изменении id
			void this.loadAddressById(String(props.id));
		} else {
			// Если id нет, очищаем форму
			this.addressInput.set('');
			this.addressCustom.set('');
			this.addressStringSignal.set('');
			this.selectedCityAutocomplete.set(null);
			this.selectedCitySelect.set(null);
			this.cityInputText.set('');
			this.selectedRegion.set('');
			this.street.set('');
			this.country.set('');
			this.cityArea.set('');
			this.settlement.set('');
			this.house.set('');
			this.flat.set('');
			this.postalCode.set('');
			this.currentCoords.set(null);
			if (this.placemark && this.map) {
				this.map.geoObjects.remove(this.placemark);
				this.placemark = null;
			}
		}
	});

	// Следим за появлением карты и координат, чтобы автоматически поставить метку
	private readonly mapCoordsEffect = effect(() => {
		if (!this.isBrowser) {
			return;
		}

		const initialized = this.mapInitialized();
		const coords = this.currentCoords();
		const city = this.selectedCityAutocomplete();

		if (!initialized) {
			return;
		}

		// Приоритет: сначала точные координаты, если есть
		if (coords && this.map) {
			const { lat, lon } = coords;
			if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
				const center: [number, number] = [lat, lon];
				this.updatePlacemark(center);
				this.map.setCenter(center);
				return;
			}
		}

		// Если координат еще нет, но уже известен город, ставим метку по городу
		if (!coords && city && this.map) {
			void this.updateMapForCity(city);
		}
	});

	/**
	 * Нормализация названия региона для сравнения
	 * Убирает сокращения, лишние пробелы, приводит к нижнему регистру
	 */
	private normalizeRegionName(name: string): string {
		return name
			.toLowerCase()
			.trim()
			.replace(/\s+/g, ' ')
			.replace(/\./g, '')
			.replace(/обл\./g, 'область')
			.replace(/край\./g, 'край')
			.replace(/респ\./g, 'республика')
			.replace(/авт\.\s*округ/g, 'автономный округ')
			.replace(/авт\.\s*обл\./g, 'автономная область');
	}

	/**
	 * Поиск совпадающего региона в списке по названию из геокодера
	 */
	private findMatchingRegion(regionFromGeo: string): string | null {
		if (!regionFromGeo) {
			return null;
		}

		const normalizedGeo = this.normalizeRegionName(regionFromGeo);

		// Сначала ищем точное совпадение
		let matched = this.regions.find(r => {
			const normalized = this.normalizeRegionName(r);
			return normalized === normalizedGeo;
		});

		if (matched) {
			return matched;
		}

		// Затем ищем частичное совпадение (регион из геокодера содержится в нашем списке)
		matched = this.regions.find(r => {
			const normalized = this.normalizeRegionName(r);
			return normalized.includes(normalizedGeo) || normalizedGeo.includes(normalized);
		});

		if (matched) {
			return matched;
		}

		// Пробуем найти по ключевым словам (например, "Москва" -> "Москва" или "Московская область")
		const keywords = normalizedGeo.split(/\s+/).filter(w => w.length > 3);
		for (const keyword of keywords) {
			matched = this.regions.find(r => {
				const normalized = this.normalizeRegionName(r);
				return normalized.includes(keyword);
			});
			if (matched) {
				return matched;
			}
		}

		return null;
	}

	ngOnInit(): void {
		if (this.isBrowser) {
			this.loadYandexMaps();
		}

		// Загрузка адреса теперь происходит в componentPropsEffect
		// который автоматически отслеживает изменения componentProps
	}

	ngAfterViewInit(): void {
		if (this.isBrowser && this.ymaps && this.mapContainer) {
			setTimeout(() => {
				this.initializeMap();
			}, 100);
		}
	}

	ngOnDestroy(): void {
		if (this.map) {
			this.map.destroy();
		}
	}

	private loadYandexMaps(): void {
		if (typeof window === 'undefined') {
			return;
		}

		const windowWithYmaps = window as Window & { ymaps?: YandexMaps };
		if (windowWithYmaps.ymaps) {
			windowWithYmaps.ymaps.ready(() => {
				this.ymaps = windowWithYmaps.ymaps || null;
				if (this.mapContainer && this.ymaps) {
					this.initializeMap();
				}
			});
			return;
		}

		const script = document.createElement('script');
		script.src = `https://api-maps.yandex.ru/2.1/?apikey=${this.YANDEX_SUGGEST_API_KEY}&lang=ru_RU`;
		script.async = true;
		script.onload = () => {
			const windowWithYmaps = window as Window & { ymaps?: YandexMaps };
			if (windowWithYmaps.ymaps) {
				windowWithYmaps.ymaps.ready(() => {
					this.ymaps = windowWithYmaps.ymaps || null;
					if (this.mapContainer && this.ymaps) {
						this.initializeMap();
					}
				});
			}
		};
		document.head.appendChild(script);
	}

	private initializeMap(): void {
		if (!this.ymaps || !this.mapContainer?.nativeElement || this.map) {
			return;
		}

		try {
			this.map = new this.ymaps.Map(this.mapContainer.nativeElement, {
				center: [55.7558, 37.6173],
				zoom: 10,
				controls: ['zoomControl', 'fullscreenControl'],
			});

			this.map.events.add('click', (e: YandexEvent) => {
				const coords = e.get('coords') as [number, number];
				this.updatePlacemark(coords);
				this.geocodeCoords(coords);
			});

			// Если координаты уже загружены из GraphQL (первое открытие по клику на узел дерева),
			// ставим метку сразу после инициализации карты
			const initialCoords = this.currentCoords();
			if (
				initialCoords &&
				Math.abs(initialCoords.lat) <= 90 &&
				Math.abs(initialCoords.lon) <= 180
			) {
				const coords: [number, number] = [initialCoords.lat, initialCoords.lon];
				this.updatePlacemark(coords);
				this.map.setCenter(coords);
			}

			this.mapInitialized.set(true);
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] Failed to initialize Yandex Map', error);
		}
	}

	private updatePlacemark(coords: [number, number]): void {
		if (!this.map || !this.ymaps) {
			return;
		}

		if (this.placemark) {
			this.map.geoObjects.remove(this.placemark);
		}

		this.placemark = new this.ymaps.Placemark(
			coords,
			{},
			{
				preset: 'islands#blueDotIcon',
				draggable: true,
			},
		);

		this.placemark.events.add('dragend', (e: YandexEvent) => {
			const target = e.get('target') as YandexPlacemark;
			const newCoords = target.geometry.getCoordinates();
			this.geocodeCoords(newCoords);
		});

		this.map.geoObjects.add(this.placemark);
	}

	private updateBalloonWithCurrentSignals(
		coords: [number, number],
		geocoderAddress: string,
	): void {
		if (!this.placemark) {
			return;
		}

		const balloonHtml = `
			<div>
				<div><strong>Адрес:</strong> ${geocoderAddress}</div>
			</div>
		`;

		this.placemark.properties.set({
			balloonContent: balloonHtml,
			iconCaption: geocoderAddress,
			hintContent: geocoderAddress,
		});
	}

	private geocodeCoords(coords: [number, number]): void {
		// Проверяем валидность координат
		const lat = coords[0];
		const lon = coords[1];
		if (
			typeof lat !== 'number' ||
			typeof lon !== 'number' ||
			isNaN(lat) ||
			isNaN(lon) ||
			Math.abs(lat) > 90 ||
			Math.abs(lon) > 180
		) {
			return;
		}

		if (!this.ymaps) {
			// Если ymaps не доступен, используем HTTP fallback
			this.getAddressFromCoordsHttp(coords).then(httpAddress => {
				if (httpAddress) {
					this.addressStringSignal.set(httpAddress);
					this.addressInput.set(httpAddress);
					this.updateBalloonWithCurrentSignals(coords, httpAddress);
				}
			});
			return;
		}

		// Пробуем JS API геокодер, при ошибке используем HTTP fallback
		this.ymaps
			.geocode(coords)
			.then((res: YandexGeocodeResult) => {
				const firstGeoObject = res.geoObjects.get(0) as YandexGeoObject;
				if (firstGeoObject) {
					const address = firstGeoObject.getAddressLine();
					this.addressStringSignal.set(address);
					this.addressInput.set(address);
					this.updateBalloonWithCurrentSignals(coords, address);
					this.currentCoords.set({ lat: coords[0], lon: coords[1] });

					// Извлекаем компоненты адреса
					try {
						const metaData = firstGeoObject.properties?.get('metaDataProperty') as
							| GeocoderMetaData
							| undefined;
						const addressDetails = metaData?.GeocoderMetaData?.AddressDetails?.Country;
						const components = metaData?.GeocoderMetaData?.Address?.Components || [];

						// Извлекаем страну
						if (addressDetails?.CountryName) {
							this.country.set(addressDetails.CountryName);
						}

						// Извлекаем компоненты адреса
						for (const component of components) {
							const kind = component.kind;
							const name = component.name;

							switch (kind) {
								case 'street':
									this.street.set(name || '');
									break;
								case 'house':
									this.house.set(name || '');
									break;
								case 'flat':
								case 'apartment':
									this.flat.set(name || '');
									break;
								case 'locality':
									if (!this.selectedCityAutocomplete()?.name) {
										// Уже установлен выше
									}
									break;
								case 'district':
								case 'area':
									this.cityArea.set(name || '');
									break;
								case 'settlement':
									this.settlement.set(name || '');
									break;
								case 'postal_code':
									this.postalCode.set(name || '');
									break;
							}
						}
					} catch (e) {
						this.logger.error(
							'[AddressViewForm] Error while parsing address components',
							e,
						);
					}

					const localities =
						typeof firstGeoObject.getLocalities === 'function'
							? firstGeoObject.getLocalities()
							: [];
					const adminAreas =
						typeof firstGeoObject.getAdministrativeAreas === 'function'
							? firstGeoObject.getAdministrativeAreas()
							: [];

					const cityName =
						(localities && localities[0]) ||
						(adminAreas && adminAreas[0]) ||
						firstGeoObject.getLocality?.() ||
						null;

					if (cityName) {
						const detectedCity: City = {
							name: String(cityName),
							lat: coords[0],
							lon: coords[1],
						};

						this.selectedCityAutocomplete.set(detectedCity);
						this.selectedCitySelect.set(detectedCity);
						this.filteredCities.set([detectedCity]);
					}

					// Пытаемся получить регион из разных источников
					let regionFromGeo: string | null = null;

					// 1. Из метаданных геокодера (самый надежный способ)
					try {
						const metaData = firstGeoObject.properties?.get('metaDataProperty') as
							| GeocoderMetaData
							| undefined;
						if (
							metaData?.GeocoderMetaData?.AddressDetails?.Country?.AdministrativeArea
						) {
							const adminArea =
								metaData.GeocoderMetaData.AddressDetails.Country.AdministrativeArea;
							regionFromGeo =
								adminArea.AdministrativeAreaName ||
								adminArea.Locality?.AdministrativeArea?.AdministrativeAreaName ||
								null;
						}
					} catch (e) {
						this.logger.error(
							'[AddressViewForm] Error while resolving region from metaData',
							e,
						);
					}

					// 2. Из adminAreas (административные области) - пробуем все элементы
					if (!regionFromGeo && adminAreas && adminAreas.length > 0) {
						// Пробуем каждый элемент adminAreas
						for (const area of adminAreas) {
							const areaStr = String(area);
							const matched = this.findMatchingRegion(areaStr);
							if (matched) {
								regionFromGeo = matched;
								break;
							}
						}
						// Если не нашли совпадение, берем первый элемент
						if (!regionFromGeo) {
							regionFromGeo = String(adminAreas[0]);
						}
					}

					// 3. Пробуем получить из компонентов адреса
					if (!regionFromGeo) {
						try {
							const metaData = firstGeoObject.properties?.get('metaDataProperty') as
								| GeocoderMetaData
								| undefined;
							const components = metaData?.GeocoderMetaData?.Address?.Components;
							if (components && Array.isArray(components)) {
								// Ищем компонент с kind = 'administrative_area_level_1' или 'province'
								const adminComponent = components.find(
									(c: AddressComponent) =>
										c.kind === 'administrative_area_level_1' ||
										c.kind === 'province' ||
										c.kind === 'region',
								);
								if (adminComponent && adminComponent.name) {
									regionFromGeo = String(adminComponent.name);
								}
							}
						} catch (e: unknown) {
							this.logger.error(
								'[AddressViewForm] Error while resolving region from address components',
								e,
							);
						}
					}

					// 4. Пробуем извлечь из полного адреса (последняя попытка)
					if (!regionFromGeo && address) {
						// Пытаемся найти регион в адресе по ключевым словам
						const addressLower = address.toLowerCase();
						for (const region of this.regions) {
							const regionLower = this.normalizeRegionName(region);
							if (addressLower.includes(regionLower)) {
								regionFromGeo = region;
								break;
							}
						}
					}

					// Обновляем регион, если нашли совпадение
					if (regionFromGeo) {
						const matchedRegion = this.findMatchingRegion(regionFromGeo);

						if (matchedRegion) {
							// Устанавливаем регион
							this.selectedRegion.set(matchedRegion);
						} else {
							// Если не нашли точное совпадение, но есть regionFromGeo, устанавливаем его как есть
							// Это позволит пользователю видеть, что регион определен, даже если он не в списке
							this.selectedRegion.set(regionFromGeo);
						}
					}
				} else {
					if (this.placemark) {
						const lat = coords[0];
						const lon = coords[1];
						const balloonHtml = `
						<div>
							<div><strong>Адрес не найден</strong></div>
							<div><small>Координаты: lat=${lat.toFixed(6)}, lon=${lon.toFixed(6)}</small></div>
						</div>
					`;
						this.placemark.properties.set({
							balloonContent: balloonHtml,
							iconCaption: `Координаты: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
							hintContent: `Координаты: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
						});
					}
				}
			})
			.catch(async () => {
				// При ошибке JS API используем HTTP fallback
				const httpAddress = await this.getAddressFromCoordsHttp(coords);

				if (httpAddress) {
					this.addressStringSignal.set(httpAddress);
					this.addressInput.set(httpAddress);
					this.updateBalloonWithCurrentSignals(coords, httpAddress);
					this.currentCoords.set({ lat: coords[0], lon: coords[1] });

					// Пытаемся определить регион из HTTP адреса
					const addressLower = httpAddress.toLowerCase();
					for (const region of this.regions) {
						const regionLower = this.normalizeRegionName(region);
						if (addressLower.includes(regionLower)) {
							const matchedRegion = this.findMatchingRegion(region);
							if (matchedRegion) {
								this.selectedRegion.set(matchedRegion);
							}
							break;
						}
					}
				} else {
					// Если и HTTP не сработал, показываем координаты
					if (this.placemark) {
						const lat = coords[0];
						const lon = coords[1];
						const balloonHtml = `
						<div>
							<div><strong>Адрес не найден</strong></div>
							<div><small>Координаты: lat=${lat.toFixed(6)}, lon=${lon.toFixed(6)}</small></div>
						</div>
					`;
						this.placemark.properties.set({
							balloonContent: balloonHtml,
							iconCaption: `Координаты: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
							hintContent: `Координаты: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
						});
					}
				}
			});
	}

	private async suggestCitiesByQuery(query: string): Promise<City[]> {
		const url = new URL('https://suggest-maps.yandex.ru/v1/suggest');
		url.searchParams.set('apikey', this.YANDEX_SUGGEST_API_KEY);
		url.searchParams.set('text', query);
		url.searchParams.set('types', 'locality');
		url.searchParams.set('results', '10');

		try {
			const response = await fetch(url.toString());
			if (!response.ok) {
				return [];
			}

			const data = (await response.json()) as YandexSuggestResponse;
			const results = data?.results ?? [];

			if (results.length === 0) {
				return [];
			}

			const cities: City[] = [];
			for (let i = 0; i < results.length; i++) {
				const result = results[i];

				const titleText = result?.title?.text ?? '';
				const subtitleText = result?.subtitle?.text ?? '';
				const textField = result?.text ?? '';

				const combined = [titleText, subtitleText].filter(Boolean).join(', ');
				const name = combined || textField;

				if (name) {
					const city: City = {
						name: name,
						lat: 0,
						lon: 0,
					};
					cities.push(city);
				}
			}

			return cities;
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] Suggest API error', error);
			return [];
		}
	}

	private async getAddressFromCoordsHttp(coords: [number, number]): Promise<string | null> {
		const lat = coords[0];
		const lon = coords[1];
		const geocodeQuery = `${lon},${lat}`;

		const url = new URL('https://geocode-maps.yandex.ru/1.x/');
		url.searchParams.set('apikey', this.YANDEX_GEOCODER_API_KEY);
		url.searchParams.set('format', 'json');
		url.searchParams.set('geocode', geocodeQuery);
		url.searchParams.set('results', '1');

		try {
			const response = await fetch(url.toString());
			if (!response.ok) {
				return null;
			}

			const data = (await response.json()) as YandexGeocoderResponse;
			const members = data?.response?.GeoObjectCollection?.featureMember ?? [];

			if (members.length === 0) {
				return null;
			}

			const geoObject = members[0].GeoObject;
			const address =
				geoObject?.metaDataProperty?.GeocoderMetaData?.text || geoObject?.name || null;

			return address;
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] HTTP geocoder error', error);
			return null;
		}
	}

	private async getCoordinatesForCity(
		cityName: string,
	): Promise<{ lat: number; lon: number } | null> {
		const url = new URL('https://geocode-maps.yandex.ru/1.x/');
		url.searchParams.set('apikey', this.YANDEX_GEOCODER_API_KEY);
		url.searchParams.set('format', 'json');
		url.searchParams.set('geocode', cityName);
		url.searchParams.set('results', '1');

		try {
			const response = await fetch(url.toString());
			if (!response.ok) {
				return null;
			}

			const data = (await response.json()) as YandexGeocoderResponse;
			const members = data?.response?.GeoObjectCollection?.featureMember ?? [];

			if (members.length === 0) {
				return null;
			}

			const geoObject = members[0].GeoObject;
			const pos: string = geoObject?.Point?.pos ?? '';
			const [lonStr, latStr] = pos.split(' ');
			const lon = Number(lonStr);
			const lat = Number(latStr);

			return { lat, lon };
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] Geocoder API error', error);
			return null;
		}
	}

	protected filterCities(event: { query: string }): void {
		const query = (event.query || '').trim();

		if (!query) {
			this.filteredCities.set([]);
			return;
		}

		if (!this.isBrowser) {
			this.filteredCities.set([]);
			return;
		}

		this.suggestCitiesByQuery(query)
			.then(cities => {
				this.filteredCities.set(cities);
			})
			.catch(() => {
				this.filteredCities.set([]);
			});
	}

	protected onCitySelectFromAutocomplete(event: AutoCompleteSelectEvent): void {
		const city = event.value as City;

		if (!city) {
			return;
		}

		this.selectedCityAutocomplete.set(city);
		this.addressInput.set(city.name);
		this.updateMapForCity(city);
	}

	protected filterCitiesForSelect(event: { query: string }): void {
		const query = (event.query || '').trim();

		if (!query) {
			this.filteredCities.set([]);
			return;
		}

		if (!this.isBrowser) {
			this.filteredCities.set([]);
			return;
		}

		this.suggestCitiesByQuery(query)
			.then(cities => {
				this.filteredCities.set(cities);
			})
			.catch(() => {
				this.filteredCities.set([]);
			});
	}

	protected onCitySelectFromSelect(event: AutoCompleteSelectEvent): void {
		const city = event.value as City;
		if (!city) {
			return;
		}

		this.selectedCitySelect.set(city);
		this.updateMapForCity(city);
	}

	private async updateMapForCity(city: City): Promise<void> {
		if (!this.isBrowser) {
			return;
		}

		if (!this.map && this.ymaps && this.mapContainer) {
			setTimeout(() => {
				this.initializeMap();
				if (this.map) {
					this.updateMapForCity(city);
				}
			}, 100);
			return;
		}

		if (!this.map) {
			return;
		}

		if (city.lat === 0 && city.lon === 0) {
			const coords = await this.getCoordinatesForCity(city.name);

			if (!coords) {
				return;
			}

			city.lat = coords.lat;
			city.lon = coords.lon;
		}

		if (Math.abs(city.lat) > 90) {
			const coords: [number, number] = [city.lon, city.lat];
			this.updatePlacemark(coords);
			this.geocodeCoords(coords);
			return;
		}

		const coords: [number, number] = [city.lat, city.lon];
		this.updatePlacemark(coords);
		this.geocodeCoords(coords);
	}

	protected onCityClearFromAutocomplete(): void {
		this.selectedCityAutocomplete.set(null);
		if (this.placemark && this.map) {
			this.map.geoObjects.remove(this.placemark);
			this.placemark = null;
		}
	}

	private buildUpdateInput(): AddressUpdateInput | null {
		const props = this.componentProps();
		if (!props?.id) {
			return null;
		}

		const city = this.selectedCityAutocomplete();
		const cityText = (this.cityInputText() || '').trim();
		const region = this.selectedRegion();
		const manualAddress = (this.addressCustom() || '').trim();
		const fullAddressFromCity = (this.addressStringSignal() || '').trim();
		const coords = this.currentCoords();

		const input: AddressUpdateInput = {
			id: String(props.id),
			addressCustom: manualAddress || null,
			// Поле "Поиск города" сохраняем отдельно и не затираем значениями из других полей.
			addressString: (this.addressInput() || '').trim() || fullAddressFromCity || undefined,
			city: cityText || city?.name || undefined,
			region: region || undefined,
			country: this.country() || undefined,
			street: this.street() || undefined,
			cityArea: this.cityArea() || undefined,
			settlement: this.settlement() || undefined,
			house: this.house() || undefined,
			flat: this.flat() || undefined,
			postalCode: this.postalCode() || undefined,
			geoLat: coords ? String(coords.lat) : city ? String(city.lat) : undefined,
			geoLon: coords ? String(coords.lon) : city ? String(city.lon) : undefined,
		};

		// Удаляем undefined значения
		Object.keys(input).forEach(key => {
			if (key !== 'id' && input[key as keyof AddressUpdateInput] === undefined) {
				delete input[key as keyof AddressUpdateInput];
			}
		});

		return input;
	}

	protected async onSave(): Promise<void> {
		if (!this.hasRequiredFields()) {
			this.notificationToastService.addToast(
				'Заполните обязательные поля: Регион и Город.',
				'error',
			);
			return;
		}

		const input = this.buildUpdateInput();
		if (!input) {
			return;
		}

		this.isSaving.set(true);
		try {
			await this.apollo
				.mutate<UpdateAddressResponse, { input: AddressUpdateInput }>({
					mutation: UPDATE_ADDRESS,
					variables: { input },
				})
				.toPromise();
			this.initialSnapshot.set(this.buildCurrentSnapshot());
			resetInlineEditState<string>(
				value => this.fieldEditModes.set(value),
				value => (this.originalValues = value),
			);
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] UpdateAddress mutation error', error);
		} finally {
			this.isSaving.set(false);
		}
	}

	protected onCancel(): void {
		// Cancel action
	}

	protected isFieldInEditMode(fieldName: string): boolean {
		return this.isEditMode() || !!this.fieldEditModes()[fieldName];
	}

	protected hasFieldsInEditMode(): boolean {
		return Object.values(this.fieldEditModes()).some(isEdit => isEdit === true);
	}

	protected onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			this.originalValues[fieldName] = this.getFieldValue(fieldName);
		}
		this.fieldEditModes.update(state => ({ ...state, [fieldName]: isEdit }));
	}

	protected onFieldCancel(fieldName: string): void {
		const original = this.originalValues[fieldName] ?? '';
		switch (fieldName) {
			case 'addressCustom':
				this.addressCustom.set(original);
				break;
			case 'addressInput':
				this.addressInput.set(original);
				break;
			case 'region':
				this.selectedRegion.set(original);
				break;
			case 'city':
				this.cityInputText.set(original);
				break;
		}
		this.fieldEditModes.update(state => ({ ...state, [fieldName]: false }));
	}

	protected getAddressCustomDisplayValue(): string {
		return this.normalizeSnapshotValue(this.addressCustom());
	}

	protected getAddressInputDisplayValue(): string {
		return this.normalizeSnapshotValue(this.addressInput());
	}

	protected getRegionDisplayValue(): string {
		return this.normalizeSnapshotValue(this.selectedRegion());
	}

	protected getCityDisplayValue(): string {
		return this.normalizeSnapshotValue(this.cityInputText());
	}

	private getFieldValue(fieldName: string): string {
		switch (fieldName) {
			case 'addressCustom':
				return this.normalizeSnapshotValue(this.addressCustom());
			case 'addressInput':
				return this.normalizeSnapshotValue(this.addressInput());
			case 'region':
				return this.normalizeSnapshotValue(this.selectedRegion());
			case 'city':
				return this.normalizeSnapshotValue(this.cityInputText());
			default:
				return '';
		}
	}

	private normalizeSnapshotValue(value: string | null | undefined): string {
		return String(value ?? '').trim();
	}

	private hasRequiredFields(): boolean {
		return !!this.selectedRegion().trim() && !!this.cityInputText().trim();
	}

	private buildCurrentSnapshot(): AddressFormSnapshot {
		const city = this.selectedCityAutocomplete();
		const coords = this.currentCoords();
		const lat = coords ? String(coords.lat) : city ? String(city.lat) : '';
		const lon = coords ? String(coords.lon) : city ? String(city.lon) : '';

		return {
			addressCustom: this.normalizeSnapshotValue(this.addressCustom()),
			addressInput: this.normalizeSnapshotValue(this.addressInput()),
			addressString: this.normalizeSnapshotValue(this.addressStringSignal()),
			cityName: this.normalizeSnapshotValue(city?.name),
			cityInputText: this.normalizeSnapshotValue(this.cityInputText()),
			region: this.normalizeSnapshotValue(this.selectedRegion()),
			country: this.normalizeSnapshotValue(this.country()),
			street: this.normalizeSnapshotValue(this.street()),
			cityArea: this.normalizeSnapshotValue(this.cityArea()),
			settlement: this.normalizeSnapshotValue(this.settlement()),
			house: this.normalizeSnapshotValue(this.house()),
			flat: this.normalizeSnapshotValue(this.flat()),
			postalCode: this.normalizeSnapshotValue(this.postalCode()),
			geoLat: this.normalizeSnapshotValue(lat),
			geoLon: this.normalizeSnapshotValue(lon),
		};
	}

	private areSnapshotsEqual(a: AddressFormSnapshot, b: AddressFormSnapshot): boolean {
		return JSON.stringify(a) === JSON.stringify(b);
	}

	private async loadAddressById(id: string): Promise<void> {
		try {
			const result = await this.apollo
				.query<GetAddressResponse>({
					query: GET_ADDRESS,
					variables: { ids: [id] },
					fetchPolicy: 'network-only',
				})
				.toPromise();

			if (
				!result ||
				!result.data ||
				!result.data.addresses ||
				result.data.addresses.length === 0
			) {
				return;
			}

			const address: AddressOutput | undefined = result.data.addresses[0];
			if (!address) {
				return;
			}

			// Загружаем все поля из сохраненного адреса
			const addressString = address.addressString ?? '';
			this.addressStringSignal.set(addressString);
			const searchCityValue = addressString || '';
			this.addressInput.set(searchCityValue);
			this.addressCustom.set(address.addressCustom || '');

			// Устанавливаем регион
			if (address.region) {
				this.selectedRegion.set(address.region);
			} else {
				this.selectedRegion.set('');
			}

			// Устанавливаем страну
			if (address.country) {
				this.country.set(address.country);
			}

			// Устанавливаем дополнительные поля
			if (address.street) {
				this.street.set(address.street);
			}
			if (address.cityArea) {
				this.cityArea.set(address.cityArea);
			}
			if (address.settlement) {
				this.settlement.set(address.settlement);
			}
			if (address.house) {
				this.house.set(address.house);
			}
			if (address.flat) {
				this.flat.set(address.flat);
			}
			if (address.postalCode) {
				this.postalCode.set(address.postalCode);
			}

			// Устанавливаем координаты
			if (address.geoLat && address.geoLon) {
				const lat = Number(address.geoLat);
				const lon = Number(address.geoLon);
				this.currentCoords.set({ lat, lon });
			} else if (addressString) {
				// Если координаты отсутствуют, но есть полный адрес, получаем координаты через геокодер
				const coords = await this.getCoordinatesForCity(addressString);
				if (coords) {
					this.currentCoords.set({ lat: coords.lat, lon: coords.lon });
				}
			}

			if (address.city) {
				// Устанавливаем текстовое значение города
				this.cityInputText.set(address.city);

				const lat = address.geoLat ? Number(address.geoLat) : 0;
				const lon = address.geoLon ? Number(address.geoLon) : 0;
				const city: City = {
					name: address.city,
					lat,
					lon,
				};

				this.selectedCityAutocomplete.set(city);
				this.selectedCitySelect.set(city);

				if (lat && lon && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
					const coords: [number, number] = [lat, lon];
					this.updatePlacemark(coords);
				} else {
					this.updateMapForCity(city);
				}
			}
			this.initialSnapshot.set(this.buildCurrentSnapshot());
		} catch (error: unknown) {
			this.logger.error('[AddressViewForm] GetAddress query error', error);
		}
	}
}
