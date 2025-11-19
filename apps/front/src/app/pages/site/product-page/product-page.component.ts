import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { BadgeModule } from 'primeng/badge';
import { DividerModule } from 'primeng/divider';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { InputNumberModule } from 'primeng/inputnumber';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { MenuItem } from 'primeng/api';

@Component({
	selector: 'ets-product-page',
	standalone: true,
	imports: [
		CommonModule,
		ButtonModule,
		BadgeModule,
		DividerModule,
		CardModule,
		TagModule,
		InputNumberModule,
		BreadcrumbModule,
	],
	templateUrl: './product-page.component.html',
	styleUrl: './product-page.component.scss',
	changeDetection: ChangeDetectionStrategy.Default,
})
export class ProductPageComponent {
	router = inject(Router);

	quantity = signal<number>(1);

	// Моковые данные для демонстрации
	product = signal({
		name: 'Синхронизатор КПП ZF 16S1650',
		brand: 'ZF',
		article: '16S1650',
		price: 12500,
		oldPrice: 15000,
		stock: 15,
		inStock: true,
		images: ['https://api.etsgroup.ru/productImages/er/81171542.jpg'],
		description: `
			Синхронизатор коробки передач ZF 16S1650 предназначен для грузовых автомобилей с механической коробкой передач ZF.
			Оригинальная запчасть от производителя, обеспечивает плавное переключение передач и длительный срок службы.
			Подходит для моделей: Mercedes Actros, MAN TGA, Volvo FH, Scania R-Series.
		`,
		characteristics: [
			{ label: 'Производитель', value: 'ZF Friedrichshafen AG' },
			{ label: 'Артикул', value: '16S1650' },
			{ label: 'Тип', value: 'Синхронизатор КПП' },
			{ label: 'Применение', value: 'Грузовые автомобили' },
			{ label: 'КПП', value: 'ZF 16S' },
			{ label: 'Вес', value: '0.85 кг' },
			{ label: 'Материал', value: 'Сталь, латунь' },
			{ label: 'Гарантия', value: '12 месяцев' },
		],
		compatibility: [
			{ brand: 'Mercedes-Benz', models: ['Actros', 'Atego', 'Axor'] },
			{ brand: 'MAN', models: ['TGA', 'TGX', 'TGL'] },
			{ brand: 'Volvo', models: ['FH', 'FM', 'FMX'] },
			{ brand: 'Scania', models: ['R-Series', 'P-Series', 'G-Series'] },
		],
		analogs: [
			{ article: '16S1651', brand: 'ZF', name: 'Синхронизатор КПП ZF 16S1651', price: 12800 },
			{ article: '16S1652', brand: 'ZF', name: 'Синхронизатор КПП ZF 16S1652', price: 13000 },
		],
	});

	breadcrumbItems: MenuItem[] = [
		{ label: 'Главная', routerLink: '/' },
		{ label: 'Каталог', routerLink: '/offers' },
		{ label: 'Запчасти КПП', routerLink: '/offers' },
		{ label: 'Синхронизатор КПП ZF 16S1650' },
	];

	selectedImageIndex = signal(0);

	selectImage(index: number) {
		this.selectedImageIndex.set(index);
	}

	addToCart() {
		// Логика добавления в корзину
		// TODO: реализовать добавление в корзину
		// brand: this.product().brand,
		// article: this.product().article,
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
