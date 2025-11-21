import {
	ChangeDetectionStrategy,
	Component,
	inject,
	signal,
	OnInit,
	OnDestroy,
	PLATFORM_ID,
} from '@angular/core';
import { CommonModule, NgOptimizedImage, isPlatformBrowser } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { DividerModule } from 'primeng/divider';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { InputNumberModule } from 'primeng/inputnumber';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { MenuItem } from 'primeng/api';
import { ProductOutput } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { GET_PRODUCT } from './product.graphql';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
	selector: 'ets-product-page',
	standalone: true,
	imports: [
		CommonModule,
		NgOptimizedImage,
		ButtonModule,
		BadgeModule,
		DividerModule,
		CardModule,
		TagModule,
		InputNumberModule,
		BreadcrumbModule,
	],
	templateUrl: './product-page.component.html',
	styleUrl: './product-page.component.css',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class ProductPageComponent implements OnInit, OnDestroy {
	router = inject(Router);
	route = inject(ActivatedRoute);
	apollo = inject(Apollo);
	platformId = inject(PLATFORM_ID);

	private routeSubscription?: Subscription;
	private isBrowser = isPlatformBrowser(this.platformId);

	quantity = signal<number>(1);
	loading = signal<boolean>(false);
	product = signal<ProductOutput | null>(null);
	selectedImageIndex = signal(0);

	breadcrumbItems: MenuItem[] = [
		{ label: 'Главная', routerLink: '/' },
		{ label: 'Каталог', routerLink: '/offers' },
	];

	ngOnInit() {
		// Загружаем начальные данные из resolver
		this.loadProductFromRoute();

		// Подписываемся на изменения роута только в браузере
		if (this.isBrowser) {
			this.routeSubscription = this.route.params.subscribe(() => {
				this.loadProductFromRoute();
			});
		}
	}

	ngOnDestroy() {
		// Отписываемся от изменений роута
		if (this.routeSubscription) {
			this.routeSubscription.unsubscribe();
		}
	}

	private loadProductFromRoute() {
		// Сначала пытаемся получить данные из resolver (для SSR)
		const productData = (this.route.snapshot.data['product'] ||
			this.route.parent?.snapshot.data['product']) as ProductOutput | null;

		if (productData) {
			this.updateProduct(productData);
		} else {
			// Если данных нет в resolver (например, при навигации в браузере),
			// загружаем их напрямую
			this.loadProduct();
		}
	}

	private loadProduct() {
		const brand =
			this.route.snapshot.params['brand'] || this.route.parent?.snapshot.params['brand'];
		const article =
			this.route.snapshot.params['article'] || this.route.parent?.snapshot.params['article'];

		if (!brand || !article) {
			this.product.set(null);
			return;
		}

		this.loading.set(true);

		this.apollo
			.query<{ products: ProductOutput[] }>({
				query: GET_PRODUCT,
				variables: {
					filter: {
						brand,
						oem: article,
					},
				},
				errorPolicy: 'all',
				fetchPolicy: 'network-only', // Всегда загружаем свежие данные при изменении роута
			})
			.pipe(
				map(result => result.data?.products?.[0] || null),
				catchError(() => of(null)),
			)
			.subscribe({
				next: product => {
					this.updateProduct(product);
					this.loading.set(false);
				},
				error: () => {
					this.product.set(null);
					this.loading.set(false);
				},
			});
	}

	private updateProduct(productData: ProductOutput | null) {
		if (productData) {
			this.product.set(productData);
			this.selectedImageIndex.set(0); // Сбрасываем индекс изображения при смене товара
			const productName =
				productData.name ||
				(productData.brand
					? `${productData.brand.name} ${productData.oem}`
					: productData.oem);
			this.breadcrumbItems = [
				{ label: 'Главная', routerLink: '/' },
				{ label: 'Каталог', routerLink: '/offers' },
				{ label: productName },
			];
		} else {
			this.product.set(null);
		}
	}

	getImageUrl(path: string): string {
		return `https://api.etsgroup.ru/productImages/${path}`;
	}

	selectImage(index: number) {
		this.selectedImageIndex.set(index);
	}

	addToCart() {
		// Логика добавления в корзину
		// TODO: реализовать добавление в корзину
		// brand: this.product()?.brand.code,
		// article: this.product()?.oem,
		// quantity: this.quantity(),
	}

	increaseQuantity() {
		this.quantity.set(this.quantity() + 1);
	}

	decreaseQuantity() {
		if (this.quantity() > 1) {
			this.quantity.set(this.quantity() - 1);
		}
	}
}
