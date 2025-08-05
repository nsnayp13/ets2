import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OfferItemComponent } from './offer-item.component';
import { OfferCalculated } from '@common/back-gql/graphql';

describe('OfferItemComponent', () => {
	let component: OfferItemComponent;
	let fixture: ComponentFixture<OfferItemComponent>;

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
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [OfferItemComponent],
		}).compileComponents();

		fixture = TestBed.createComponent(OfferItemComponent);
		component = fixture.componentInstance;
		component.offer = mockOffer;
		fixture.detectChanges();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	describe('Delivery Type Toggle', () => {
		it('should initialize with regular delivery by default', () => {
			expect(component.deliveryType()).toBe('regular');
		});

		it('should show both delivery types when both are available', () => {
			const availableTypes = component.availableDeliveryTypes();
			expect(availableTypes).toContain('regular');
			expect(availableTypes).toContain('avia');
			expect(availableTypes.length).toBe(2);
		});

		it('should toggle between delivery types when both are available', () => {
			// Начинаем с обычной доставки
			expect(component.deliveryType()).toBe('regular');

			// Переключаем на авиа
			component.toggleDeliveryType();
			expect(component.deliveryType()).toBe('avia');

			// Переключаем обратно на обычную
			component.toggleDeliveryType();
			expect(component.deliveryType()).toBe('regular');
		});

		it('should show correct delivery srok for current type', () => {
			// Для обычной доставки
			component.deliveryType.set('regular');
			expect(component.currentDeliverySrok()).toBe(5);

			// Для авиадоставки
			component.deliveryType.set('avia');
			expect(component.currentDeliverySrok()).toBe(2);
		});

		it('should show correct icon for current delivery type', () => {
			// Для обычной доставки
			component.deliveryType.set('regular');
			expect(component.currentDeliveryIcon()).toBe('fa-truck');

			// Для авиадоставки
			component.deliveryType.set('avia');
			expect(component.currentDeliveryIcon()).toBe('fa-plane');
		});

		it('should not toggle when only one delivery type is available', () => {
			// Создаем оффер только с обычной доставкой
			const offerWithOnlyRegular: OfferCalculated = {
				...mockOffer,
				delivery: {
					srok: 5,
					aviaSrok: null,
					aviaPrice: null,
				},
			};

			component.offer = offerWithOnlyRegular;
			fixture.detectChanges();

			const availableTypes = component.availableDeliveryTypes();
			expect(availableTypes).toEqual(['regular']);

			// Переключатель не должен работать
			component.toggleDeliveryType();
			expect(component.deliveryType()).toBe('regular');
		});
	});

	describe('Delivery Display', () => {
		it('should show delivery tag when srok > 0', () => {
			component.deliveryType.set('regular');
			expect(component.currentDeliverySrok()).toBeGreaterThan(0);
		});

		it('should show "в наличии" when srok === 0', () => {
			const offerInStock: OfferCalculated = {
				...mockOffer,
				delivery: {
					srok: 0,
					aviaSrok: null,
					aviaPrice: null,
				},
			};

			component.offer = offerInStock;
			fixture.detectChanges();

			expect(component.currentDeliverySrok()).toBe(0);
		});

		it('should handle null values correctly', () => {
			const offerWithNulls: OfferCalculated = {
				...mockOffer,
				delivery: {
					srok: 0,
					aviaSrok: null,
					aviaPrice: null,
				},
			};

			component.offer = offerWithNulls;
			fixture.detectChanges();

			// Проверяем, что доступные типы доставки пустые
			expect(component.availableDeliveryTypes()).toEqual([]);

			// Проверяем, что товар считается в наличии
			expect(component.isInStock()).toBe(true);
		});
	});
});
