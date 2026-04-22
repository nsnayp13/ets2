import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	computed,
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
import { ButtonModule } from 'primeng/button';
import { ScrollPanel } from 'primeng/scrollpanel';
import { SelectModule } from 'primeng/select';
import { Apollo } from 'apollo-angular';
import type { AddressCreateInput, AddressOutput, AddressUpdateInput } from '@common/back-gql/graphql';
import {
	CREATE_ADDRESS,
	UPDATE_ADDRESS,
	type CreateAddressResponse,
	type UpdateAddressResponse,
} from '../address-form.graphql';
import { LoggerService } from '../../../../../core/services/logger.service';
import { CompanyService } from '../../services/company.service';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { ControlWrapComponent } from '@ui/components/form-control-wrap/control-wrap/control-wrap.component';
import { ControlViewComponent } from '@ui/components/form-control-wrap/control-view/control-view.component';
import { ControlComponent } from '@ui/components/form-control-wrap/control/control.component';
import { FormActionsComponent } from '@app/shared/components/form-actions/form-actions.component';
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

interface AddressCreateFormSnapshot {
	addressCustom: string;
	addressInput: string;
	addressString: string;
	cityInputText: string;
	region: string;
	cityName: string;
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

@Component({
	selector: 'ets-address-create-form',
	standalone: true,
	imports: [
		CommonModule,
		FormsModule,
		AutoCompleteModule,
		InputTextModule,
		CardModule,
		ButtonModule,
		ScrollPanel,
		SelectModule,
		TextComponent,
		ButtonComponent,
		FormActionsComponent,
		ControlWrapComponent,
		ControlViewComponent,
		ControlComponent,
	],
	templateUrl: './address-create-form.component.html',
	styleUrls: ['./address-create-form.component.css'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddressCreateFormComponent implements OnInit, AfterViewInit, OnDestroy {
	// Входные параметры компонента
	readonly componentProps = input<{ id?: number; clientId?: number } | undefined>(undefined);
	readonly isEditMode = input<boolean>(false);
	readonly onCreated = input<((created: AddressOutput) => void) | undefined>(undefined);

	private readonly platformId = inject(PLATFORM_ID);
	readonly isBrowser = isPlatformBrowser(this.platformId);
	private readonly logger = inject(LoggerService);
	private readonly apollo = inject(Apollo);
	private readonly companyService = inject(CompanyService);
	private readonly notificationToastService = inject(NotificationToastService);

	@ViewChild('mapContainer', { static: false }) mapContainer!: ElementRef<HTMLDivElement>;

	// Сигналы для управления состоянием
	protected readonly addressCustom = signal<string>('');
	protected readonly addressInput = signal<string>('');
	protected readonly addressString = signal<string>('');
	protected readonly selectedCity = signal<City | null>(null);
	protected readonly selectedCityAutocomplete = signal<City | null>(null);
	protected readonly selectedCitySelect = signal<City | null>(null);
	protected readonly cityInputText = signal<string>('');
	protected readonly selectedRegion = signal<string>('');
	protected readonly filteredCities = signal<City[]>([]);
	protected readonly mapInitialized = signal(false);
	protected readonly isSaving = signal(false);
	protected readonly fieldEditModes = signal<Record<string, boolean>>({});
	protected readonly initialSnapshot = signal<AddressCreateFormSnapshot | null>(null);
	private originalValues: Record<string, string> = {};

	protected readonly hasUnsavedChanges = computed(() => {
		const initial = this.initialSnapshot();
		if (!initial) {
			return false;
		}
		return !this.areSnapshotsEqual(initial, this.buildCurrentSnapshot());
	});

	protected readonly regions: string[] = RUSSIAN_REGIONS;
	protected readonly regionOptions = computed(() =>
		this.regions.map(region => ({ label: region, value: region })),
	);

	// Яндекс карта API
	private ymaps: YandexMaps | null = null;
	private map: YandexMap | null = null;
	private placemark: YandexPlacemark | null = null;
	// API ключи Яндекс (проверь, что они актуальные и привязаны к нужным доменам)
	// Получить/настроить ключи можно на https://developer.tech.yandex.ru/services/
	// Ключ для Геосаджеста (Suggest API)
	private readonly YANDEX_SUGGEST_API_KEY = '29537297-6b05-4cad-b0d8-cb5a85457170';
	// Ключ для Геокодера (Geocoder API)
	private readonly YANDEX_GEOCODER_API_KEY = 'f667fbfe-201b-4bd9-937b-0950f04ba746';

	ngOnInit(): void {
		this.initialSnapshot.set(this.buildCurrentSnapshot());
		if (this.isBrowser) {
			this.loadYandexMaps();
		}
	}

	ngAfterViewInit(): void {
		// Ждем инициализации карты после рендеринга view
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

	// Загрузка Яндекс карт API
	private loadYandexMaps(): void {
		if (typeof window === 'undefined') {
			return;
		}

		// Если API уже загружен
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

		// Загружаем JS API карт (использует свой ключ, обычно совпадает с ключом Геосаджеста)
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

	// Инициализация карты
	private initializeMap(): void {
		if (!this.ymaps || !this.mapContainer?.nativeElement || this.map) {
			return;
		}

		try {
			// Создаем карту с центром по умолчанию (Москва)
			// В Яндекс.Картах координаты: [широта, долгота] = [lat, lon]
			this.map = new this.ymaps.Map(this.mapContainer.nativeElement, {
				center: [55.7558, 37.6173], // Москва: [lat, lon]
				zoom: 10,
				controls: ['zoomControl', 'fullscreenControl'],
			});

			// Обработчик клика на карте
			this.map.events.add('click', (e: YandexEvent) => {
				const coords = e.get('coords') as [number, number];
				this.updatePlacemark(coords);
				this.geocodeCoords(coords);
			});

			this.mapInitialized.set(true);
		} catch (error) {
			this.logger.error('[AddressCreateForm] Failed to initialize Yandex Map', error);
		}
	}

	// Обновление метки на карте
	private updatePlacemark(coords: [number, number]): void {
		if (!this.map || !this.ymaps) {
			return;
		}

		// Удаляем старую метку
		if (this.placemark) {
			this.map.geoObjects.remove(this.placemark);
		}

		// coords в формате [lat, lon]
		const lat = coords[0];
		const lon = coords[1];
		const currentCity = this.selectedCity();
		const balloonTitle =
			currentCity?.name ?? `Координаты: lat=${lat.toFixed(5)}, lon=${lon.toFixed(5)}`;

		// Создаем новую метку
		this.placemark = new this.ymaps.Placemark(
			coords,
			{
				balloonContent: balloonTitle,
			},
			{
				preset: 'islands#blueDotIcon',
				draggable: true, // Делаем метку перетаскиваемой
			},
		);

		// При окончании перетаскивания метки обновляем данные по новым координатам
		this.placemark.events.add('dragend', (e: YandexEvent) => {
			const target = e.get('target') as YandexPlacemark;
			const newCoords = target.geometry.getCoordinates();
			this.geocodeCoords(newCoords);
		});

		this.map.geoObjects.add(this.placemark);
		this.map.setCenter(coords);
	}

	// Геокодирование координат для получения адреса
	private geocodeCoords(coords: [number, number]): void {
		if (!this.ymaps) {
			return;
		}

		this.ymaps.geocode(coords).then((res: YandexGeocodeResult) => {
			const firstGeoObject = res.geoObjects.get(0) as YandexGeoObject;
			if (firstGeoObject) {
				const address = firstGeoObject.getAddressLine();
				this.addressString.set(address);

				// Пытаемся определить город из результата геокодирования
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
					// coords в формате [lat, lon] (стандарт Яндекс.Карт)
					const detectedCity: City = {
						name: String(cityName),
						lat: coords[0], // Широта
						lon: coords[1], // Долгота
					};
					this.selectedCity.set(detectedCity);
				}
			}
		});
	}

	/**
	 * Вспомогательный метод: прямой HTTP-вызов Yandex Suggest API
	 * через https://suggest-maps.yandex.ru/v1/suggest
	 * Быстрый поиск городов для автокомплита.
	 */
	private async suggestCitiesByQuery(query: string): Promise<City[]> {
		const url = new URL('https://suggest-maps.yandex.ru/v1/suggest');
		url.searchParams.set('apikey', this.YANDEX_SUGGEST_API_KEY);
		url.searchParams.set('text', query);
		url.searchParams.set('types', 'locality'); // Только города
		url.searchParams.set('results', '10'); // Максимум результатов

		try {
			const response = await fetch(url.toString());
			if (!response.ok) {
				return [];
			}

			const data = (await response.json()) as YandexSuggestResponse;
			const results = data?.results ?? [];

			// Если нет результатов, сразу возвращаем пустой массив
			if (results.length === 0) {
				return [];
			}

			// Преобразуем результаты в формат City
			const cities: City[] = [];
			for (let i = 0; i < results.length; i++) {
				const result = results[i];

				// Пробуем разные способы извлечения названия
				const titleText = result?.title?.text ?? '';
				const subtitleText = result?.subtitle?.text ?? '';
				const textField = result?.text ?? '';
				const name = titleText || subtitleText || textField;

				// Добавляем город БЕЗ координат (Suggest API не возвращает координаты!)
				if (name) {
					// Добавляем город с нулевыми координатами
					// Координаты будут получены позже через Geocoder API
					const city: City = {
						name: name,
						lat: 0, // Будет заполнено через Geocoder
						lon: 0, // Будет заполнено через Geocoder
					};
					cities.push(city);
				}
			}

			return cities;
		} catch {
			return [];
		}
	}

	/**
	 * Получение координат города через Geocoder API
	 */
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
		} catch {
			return null;
		}
	}

	// Фильтрация городов для автокомплита через HTTPS API Yandex Suggest (быстрее для автокомплита)
	protected filterCities(event: { query: string }): void {
		const query = (event.query || '').trim();

		if (!query) {
			this.filteredCities.set([]);
			return;
		}

		// В браузере используем fetch к https://suggest-maps.yandex.ru
		if (!this.isBrowser) {
			this.filteredCities.set([]);
			return;
		}

		// Используем Suggest API для автокомплита (быстрее чем geocoder)
		this.suggestCitiesByQuery(query)
			.then(cities => {
				this.filteredCities.set(cities);
			})
			.catch(() => {
				this.filteredCities.set([]);
			});
	}

	// Обработка выбора города
	protected onCitySelect(event: AutoCompleteSelectEvent): void {
		const city = event.value as City;

		if (!city) {
			return;
		}

		this.selectedCity.set(city);
		this.addressString.set(city.name);
		this.updateMapForCity(city);
	}

	// Обработка выбора города из первого автокомплита (по вводу адреса)
	protected onCitySelectFromAutocomplete(event: AutoCompleteSelectEvent): void {
		const city = event.value as City;

		if (!city) {
			return;
		}

		this.selectedCityAutocomplete.set(city);
		this.addressInput.set(city.name);
		this.selectedCity.set(city);
		this.updateMapForCity(city);
	}

	// Обновление карты при выборе города (получаем координаты через Geocoder API)
	private async updateMapForCity(city: City): Promise<void> {
		if (!this.isBrowser) {
			return;
		}

		// Если карта ещё не инициализирована, пробуем отложенный вызов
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

		// Suggest API не возвращает координаты, получаем через Geocoder
		if (city.lat === 0 && city.lon === 0) {
			const coords = await this.getCoordinatesForCity(city.name);

			if (!coords) {
				return;
			}

			// Обновляем объект city
			city.lat = coords.lat;
			city.lon = coords.lon;
		}

		// Проверяем, что координаты адекватные (широта -90...90, долгота -180...180)
		if (Math.abs(city.lat) > 90) {
			// Меняем местами
			const coords: [number, number] = [city.lon, city.lat];
			this.updatePlacemark(coords);
			this.geocodeCoords(coords);
			return;
		}

		// В Яндекс.Картах координаты: [широта, долгота] = [lat, lon]
		const coords: [number, number] = [city.lat, city.lon];
		this.updatePlacemark(coords);
		// Обновляем текстовый адрес по координатам города
		this.geocodeCoords(coords);
	}

	// Очистка выбранного города
	protected onCityClear(): void {
		this.selectedCity.set(null);
		if (this.placemark && this.map) {
			this.map.geoObjects.remove(this.placemark);
			this.placemark = null;
		}
	}

	protected onCityClearFromAutocomplete(): void {
		this.addressInput.set('');
		this.selectedCityAutocomplete.set(null);
		this.onCityClear();
	}

	// Обработка выбора города из второго автокомплита (селект города)
	protected onCitySelectFromSelect(event: AutoCompleteSelectEvent): void {
		const city = event.value as City;

		if (!city) {
			return;
		}

		this.selectedCitySelect.set(city);
		this.selectedCity.set(city);
		this.updateMapForCity(city);
	}

	// Локальный тип: AddressCreateInput + обязательный clientId
	private buildCreateInput(): (AddressCreateInput & { clientId: number }) | null {
		const props = this.componentProps();
		const clientId = props?.clientId ?? null;

		const customAddress = (this.addressCustom() || '').trim();
		const searchCityText = (this.addressInput() || '').trim();
		const fullAddressFromCity = (this.addressString() || '').trim();
		const region = (this.selectedRegion() || '').trim();

		const cityFromAutocomplete = this.selectedCityAutocomplete();
		const cityFromSelect = this.selectedCitySelect();
		const city = cityFromAutocomplete || cityFromSelect || this.selectedCity();
		const cityText = (this.cityInputText() || '').trim();

		if (!customAddress && !searchCityText && !city && !cityText) {
			return null;
		}

		if (clientId == null) {
			return null;
		}

		const input: AddressCreateInput & { clientId: number } = {
			addressCustom: customAddress || null,
			// Поле "Поиск города" сохраняем отдельно и не затираем значениями из других полей.
			addressString: searchCityText || fullAddressFromCity || undefined,
			city: cityText || city?.name || undefined,
			region: region || undefined,
			geoLat: city && typeof city.lat === 'number' ? String(city.lat) : undefined,
			geoLon: city && typeof city.lon === 'number' ? String(city.lon) : undefined,
			clientId,
		};

		// Удаляем undefined значения, но не трогаем clientId
		Object.keys(input).forEach(key => {
			const value = input[key as keyof typeof input];
			if (value === undefined && key !== 'clientId') {
				delete input[key as keyof typeof input];
			}
		});

		return input;
	}

	private buildUpdateInput(addressId: string): AddressUpdateInput | null {
		const customAddress = (this.addressCustom() || '').trim();
		const searchCityText = (this.addressInput() || '').trim();
		const fullAddressFromCity = (this.addressString() || '').trim();
		const region = (this.selectedRegion() || '').trim();
		const cityFromAutocomplete = this.selectedCityAutocomplete();
		const cityFromSelect = this.selectedCitySelect();
		const city = cityFromAutocomplete || cityFromSelect || this.selectedCity();
		const cityText = (this.cityInputText() || '').trim();

		const input: AddressUpdateInput = {
			id: addressId,
			addressCustom: customAddress || null,
			// Поле "Поиск города" сохраняем отдельно и не затираем значениями из других полей.
			addressString: searchCityText || fullAddressFromCity || undefined,
			city: cityText || city?.name || undefined,
			region: region || undefined,
			geoLat: city && typeof city.lat === 'number' ? String(city.lat) : undefined,
			geoLon: city && typeof city.lon === 'number' ? String(city.lon) : undefined,
		};

		Object.keys(input).forEach(key => {
			if (key !== 'id' && input[key as keyof AddressUpdateInput] === undefined) {
				delete input[key as keyof AddressUpdateInput];
			}
		});

		return input;
	}

	// Сохранение адреса через GraphQL
	protected async onSave(): Promise<void> {
		if (!this.hasRequiredFields()) {
			this.notificationToastService.addToast(
				'Заполните обязательные поля: Регион и Город.',
				'error',
			);
			return;
		}

		this.isSaving.set(true);
		try {
			const props = this.componentProps();
			const clientId = props?.clientId;
			const hasExistingId = props?.id != null && props.id !== 0;

			if (hasExistingId) {
				const updateInput = this.buildUpdateInput(String(props.id));
				if (!updateInput) {
					return;
				}
				const updateResult = await this.apollo
					.mutate<UpdateAddressResponse, { input: AddressUpdateInput }>({
						mutation: UPDATE_ADDRESS,
						variables: { input: updateInput },
						refetchQueries: [],
					})
					.toPromise();
				const updated = updateResult?.data?.updateAddress as AddressOutput | undefined;
				if (updated && typeof clientId === 'number') {
					this.companyService.updateAddressInClient(clientId, updated);
				}
			} else {
				const createInput = this.buildCreateInput();
				if (!createInput) {
					return;
				}
				const createResult = await this.apollo
					.mutate<
						CreateAddressResponse,
						{ input: AddressCreateInput & { clientId: number } }
					>({
						mutation: CREATE_ADDRESS,
						variables: { input: createInput },
						refetchQueries: [], // Не обновляем кэш автоматически, т.к. обновляем реактивно
					})
					.toPromise();
				const created = createResult?.data?.createAddress as AddressOutput | undefined;
				if (created && typeof clientId === 'number') {
					this.companyService.addAddressToClient(clientId, created);
					this.onCreated()?.(created);
				}
			}
			resetInlineEditState<string>(
				value => this.fieldEditModes.set(value),
				value => (this.originalValues = value),
			);
			this.initialSnapshot.set(this.buildCurrentSnapshot());
		} catch (error: unknown) {
			this.logger.error('[AddressCreateForm] CreateAddress mutation error', error);
		} finally {
			this.isSaving.set(false);
		}
	}

	// Отмена
	protected onCancel(): void {
		this.addressString.set('');
		this.selectedCity.set(null);
		this.onCityClear();
		this.cityInputText.set('');
	}

	protected isFieldInEditMode(fieldName: string): boolean {
		return this.isEditMode() || !!this.fieldEditModes()[fieldName];
	}

	protected showInlineCancel(fieldName: string): boolean {
		return !this.isEditMode() && this.isFieldInEditMode(fieldName);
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
				this.onMoveLinkRelatedDataReset();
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
		return this.addressCustom().trim();
	}

	protected getAddressInputDisplayValue(): string {
		return this.addressInput().trim();
	}

	protected getRegionDisplayValue(): string {
		return this.selectedRegion().trim();
	}

	protected getCityDisplayValue(): string {
		return this.cityInputText().trim();
	}

	private getFieldValue(fieldName: string): string {
		switch (fieldName) {
			case 'addressCustom':
				return this.addressCustom();
			case 'addressInput':
				return this.addressInput();
			case 'region':
				return this.selectedRegion();
			case 'city':
				return this.cityInputText();
			default:
				return '';
		}
	}

	private onMoveLinkRelatedDataReset(): void {
		if (!this.addressInput().trim()) {
			this.selectedCityAutocomplete.set(null);
			this.filteredCities.set([]);
		}
	}

	private hasRequiredFields(): boolean {
		return !!this.selectedRegion().trim() && !!this.cityInputText().trim();
	}

	private normalizeSnapshotValue(value: string | null | undefined): string {
		return String(value ?? '').trim();
	}

	private buildCurrentSnapshot(): AddressCreateFormSnapshot {
		const city = this.selectedCityAutocomplete() || this.selectedCitySelect() || this.selectedCity();
		return {
			addressCustom: this.normalizeSnapshotValue(this.addressCustom()),
			addressInput: this.normalizeSnapshotValue(this.addressInput()),
			addressString: this.normalizeSnapshotValue(this.addressString()),
			cityInputText: this.normalizeSnapshotValue(this.cityInputText()),
			region: this.normalizeSnapshotValue(this.selectedRegion()),
			cityName: this.normalizeSnapshotValue(city?.name),
			geoLat: this.normalizeSnapshotValue(
				city && typeof city.lat === 'number' ? String(city.lat) : '',
			),
			geoLon: this.normalizeSnapshotValue(
				city && typeof city.lon === 'number' ? String(city.lon) : '',
			),
		};
	}

	private areSnapshotsEqual(a: AddressCreateFormSnapshot, b: AddressCreateFormSnapshot): boolean {
		return JSON.stringify(a) === JSON.stringify(b);
	}
}
