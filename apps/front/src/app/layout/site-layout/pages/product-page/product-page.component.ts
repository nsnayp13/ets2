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
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProductOutput } from '@common/back-gql/graphql';
import { Subscription } from 'rxjs';
import { Apollo } from 'apollo-angular';
import { map, catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { GET_PRODUCT } from './product.graphql';

@Component({
	selector: 'app-product-page',
	standalone: true,
	imports: [CommonModule, NgOptimizedImage, RouterLink],
	templateUrl: './product-page.component.html',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class ProductPageComponent implements OnInit, OnDestroy {
	route = inject(ActivatedRoute);
	apollo = inject(Apollo);
	platformId = inject(PLATFORM_ID);

	private routeSubscription?: Subscription;
	private isBrowser = isPlatformBrowser(this.platformId);

	quantity = signal<number>(1);
	loading = signal<boolean>(false);
	product = signal<ProductOutput | null>(null);
	selectedImageIndex = signal(0);

	breadcrumbItems: { label: string; routerLink?: string }[] = [
		{ label: 'Главная', routerLink: '/layout/main' },
		{ label: 'Каталог', routerLink: '/layout/warehouse' },
	];

	ngOnInit() {
		this.loadProductFromRoute();
		if (this.isBrowser) {
			this.routeSubscription = this.route.params.subscribe(() => {
				this.loadProductFromRoute();
			});
		}
	}

	ngOnDestroy() {
		this.routeSubscription?.unsubscribe();
	}

	private loadProductFromRoute() {
		const productData = (this.route.snapshot.data['product'] ||
			this.route.parent?.snapshot.data['product']) as ProductOutput | null;

		if (productData) {
			this.updateProduct(productData);
		} else {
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
					filter: { brand, oem: article },
				},
				errorPolicy: 'all',
				fetchPolicy: 'network-only',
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
			this.selectedImageIndex.set(0);
			const productName =
				productData.name ||
				(productData.brand
					? `${productData.brand.name} ${productData.oem}`
					: productData.oem);
			this.breadcrumbItems = [
				{ label: 'Главная', routerLink: '/layout/main' },
				{ label: 'Каталог', routerLink: '/layout/warehouse' },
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
		// TODO: реализовать добавление в корзину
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
