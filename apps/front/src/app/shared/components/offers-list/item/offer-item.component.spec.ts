import { ComponentFixture, TestBed, waitForAsync } from '@angular/core/testing';
import { OfferItemComponent } from './offer-item.component';
import { ApolloTestingModule } from 'apollo-angular/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { OfferCalculated } from '@common/back-gql/graphql';
import { ActivatedRoute } from '@angular/router';
import { of } from 'rxjs';

describe('OfferItemComponent', () => {
	let component: OfferItemComponent;
	let fixture: ComponentFixture<OfferItemComponent>;

	beforeEach(waitForAsync(() => {
		TestBed.configureTestingModule({
			imports: [OfferItemComponent, ApolloTestingModule],
			providers: [
				provideNoopAnimations(),
				{
					provide: ActivatedRoute,
					useValue: {
						params: of({ id: '123' }), // пример мока для параметров маршрута
						snapshot: { paramMap: { get: () => '123' } }, // если компонент использует snapshot
					},
				},
			],
		}).compileComponents(); // compileComponents возвращает промис
	}));

	// Переписать тесты

	const mockOffer: OfferCalculated = {
		id: 1,
		productId: 1,
		name: 'Test Product',
		brand: 'Test Brand',
		rest: 10,
		inSale: true,
		delivery: {
			srok: 5,
			aviaSrok: 2,
			aviaPrice: 1000,
		},
		pricelist: {
			id: 1,
			isEts: true,
			probability: 0.9,
			name: 'Test Pricelist',
			shortName: 'TP',
		},
		prices: {
			price: 100,
			specialPrice: null,
			rivalPrices: [],
			priceOrigin: 100,
		},
		multyQty: 1,
		weight: '1.5',
		oem: 'TEST123',
		basketItem: null, // Товар не в корзине по умолчанию
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [OfferItemComponent, ApolloTestingModule],
		}).compileComponents();

		fixture = TestBed.createComponent(OfferItemComponent);
		component = fixture.componentInstance;
		component.offer = mockOffer;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	// describe('Delivery Type Toggle', () => {
	// 	it('should initialize with truck delivery by default when not in cart', () => {
	// 		expect(component.deliveryType()).toBe('truck');
	// 	});

	// 	it('should initialize with basketItem.avia when item is in cart', () => {
	// 		const offerInCart: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: true, // Авиадоставка
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCart;
	// 		fixture.detectChanges();

	// 		expect(component.deliveryType()).toBe('avia');
	// 	});

	// 	it('should toggle between delivery types when both are available and not in cart', () => {
	// 		// Начинаем с обычной доставки
	// 		expect(component.deliveryType()).toBe('truck');
	// 	});

	// 	it('should toggle between delivery types when both are available and item is in cart', () => {
	// 		const offerInCart: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: false, // Начинаем с обычной доставки
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCart;
	// 		fixture.detectChanges();

	// 		// Начинаем с обычной доставки из корзины
	// 		expect(component.deliveryType()).toBe('truck');
	// 	});

	// 	it('should show correct delivery srok for current type', () => {
	// 		// Для обычной доставки
	// 		component.deliveryType.set('truck');
	// 		expect(component.currentDeliverySrok()).toBe(5);

	// 		// Для авиадоставки
	// 		component.deliveryType.set('avia');
	// 		expect(component.currentDeliverySrok()).toBe(2);
	// 	});

	// 	it('should show correct icon for current delivery type', () => {
	// 		// Для обычной доставки
	// 		component.deliveryType.set('truck');
	// 		expect(component.currentDeliveryIcon()).toBe('fa-truck');

	// 		// Для авиадоставки
	// 		component.deliveryType.set('avia');
	// 		expect(component.currentDeliveryIcon()).toBe('fa-plane');
	// 	});

	// 	it('should not toggle when only one delivery type is available', () => {
	// 		// Создаем оффер только с обычной доставкой
	// 		const offerWithOnlyTruck: OfferCalculated = {
	// 			...mockOffer,
	// 			delivery: {
	// 				srok: 5,
	// 				aviaSrok: null,
	// 				aviaPrice: null,
	// 			},
	// 		};

	// 		component.offer = offerWithOnlyTruck;
	// 		fixture.detectChanges();
	// 	});

	// 	it('should prioritize basketItem.avia over default when both are available', () => {
	// 		const offerInCart: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: true, // Авиадоставка в корзине
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCart;
	// 		fixture.detectChanges();

	// 		// Должен установиться тип доставки из корзины, а не по умолчанию
	// 		expect(component.deliveryType()).toBe('avia');
	// 	});
	// });

	// describe('Delivery Display', () => {
	// 	it('should show delivery tag when srok > 0', () => {
	// 		component.deliveryType.set('truck');
	// 		expect(component.currentDeliverySrok()).toBeGreaterThan(0);
	// 	});

	// 	it('should show "в наличии" when srok === 0', () => {
	// 		const offerInStock: OfferCalculated = {
	// 			...mockOffer,
	// 			delivery: {
	// 				srok: 0,
	// 				aviaSrok: null,
	// 				aviaPrice: null,
	// 			},
	// 		};

	// 		component.offer = offerInStock;
	// 		fixture.detectChanges();

	// 		expect(component.currentDeliverySrok()).toBe(0);
	// 	});

	// 	it('should handle null values correctly', () => {
	// 		const offerWithNulls: OfferCalculated = {
	// 			...mockOffer,
	// 			delivery: {
	// 				srok: 0,
	// 				aviaSrok: null,
	// 				aviaPrice: null,
	// 			},
	// 		};

	// 		component.offer = offerWithNulls;
	// 		fixture.detectChanges();

	// 		// Проверяем, что товар считается в наличии
	// 		expect(component.isInStock()).toBe(true);
	// 	});
	// });

	// describe('Basket Item Logic', () => {
	// 	it('should show item as not in cart when basketItem is null', () => {
	// 		expect(component.isAddedToCart()).toBe(false);
	// 	});

	// 	it('should show item as in cart when basketItem exists', () => {
	// 		const offerInCart: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 2,
	// 				price: 100,
	// 				sum: 200,
	// 				avia: false,
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCart;
	// 		fixture.detectChanges();

	// 		expect(component.isAddedToCart()).toBe(true);
	// 	});

	// 	it('should show correct quantity when item is in cart', () => {
	// 		const offerInCart: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 3,
	// 				price: 100,
	// 				sum: 300,
	// 				avia: false,
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCart;
	// 		fixture.detectChanges();

	// 		expect(component.inputQuantity()).toBe(3);
	// 	});

	// 	it('should initialize delivery type from basketItem.avia when item is in cart', () => {
	// 		const offerInCartWithAvia: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: true, // Авиадоставка
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCartWithAvia;
	// 		fixture.detectChanges();

	// 		// Должен установиться тип доставки из basketItem.avia
	// 		expect(component.deliveryType()).toBe('avia');
	// 	});

	// 	it('should initialize delivery type as truck when basketItem.avia is false', () => {
	// 		const offerInCartWithTruck: OfferCalculated = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: false, // Обычная доставка
	// 				name: 'Test Product',
	// 			},
	// 		};

	// 		component.offer = offerInCartWithTruck;
	// 		fixture.detectChanges();

	// 		// Должен установиться тип доставки из basketItem.avia
	// 		expect(component.deliveryType()).toBe('truck');
	// 	});

	// 	it('should not change delivery type when basketItem is null', () => {
	// 		// Устанавливаем тип доставки вручную
	// 		component.deliveryType.set('avia');

	// 		// Обновляем оффер без basketItem
	// 		component.offer = {
	// 			...mockOffer,
	// 			basketItem: null,
	// 		};
	// 		fixture.detectChanges();

	// 		// Тип доставки должен остаться тем же
	// 		expect(component.deliveryType()).toBe('avia');
	// 	});

	// 	it('should sync delivery type when basketItem changes', () => {
	// 		// Начинаем с товара не в корзине
	// 		component.offer = {
	// 			...mockOffer,
	// 			basketItem: null,
	// 		};
	// 		fixture.detectChanges();

	// 		// Устанавливаем тип доставки вручную
	// 		component.deliveryType.set('truck');

	// 		// Добавляем товар в корзину с авиадоставкой
	// 		component.offer = {
	// 			...mockOffer,
	// 			basketItem: {
	// 				id: '1',
	// 				quantity: 1,
	// 				price: 100,
	// 				sum: 100,
	// 				avia: true,
	// 				name: 'Test Product',
	// 			},
	// 		};
	// 		fixture.detectChanges();

	// 		// Тип доставки должен синхронизироваться с basketItem.avia
	// 		expect(component.deliveryType()).toBe('avia');
	// 	});
	// });
});
