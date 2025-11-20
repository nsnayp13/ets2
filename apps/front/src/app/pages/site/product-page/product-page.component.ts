import { ChangeDetectionStrategy, Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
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
export class ProductPageComponent implements OnInit {
	router = inject(Router);
	route = inject(ActivatedRoute);

	quantity = signal<number>(1);
	loading = signal<boolean>(false);
	product = signal<ProductOutput | null>(null);
	selectedImageIndex = signal(0);

	breadcrumbItems: MenuItem[] = [
		{ label: 'Главная', routerLink: '/' },
		{ label: 'Каталог', routerLink: '/offers' },
	];

	ngOnInit() {
		const productData = (this.route.snapshot.data['product'] ||
			this.route.parent?.snapshot.data['product']) as ProductOutput | null;

		if (productData) {
			this.product.set(productData);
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
