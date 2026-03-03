import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
	selector: 'app-main-page',
	standalone: true,
	imports: [RouterLink],
	template: `
		<div class="flex flex-wrap gap-4 justify-center my-6">
			<a
				routerLink="/layout/warehouse"
				class="bg-orange-600 hover:bg-orange-700 text-white font-bold py-3 px-6 rounded-lg shadow-lg transition"
			>
				Перейти в каталог
			</a>
			<a
				href="tel:+74997531418"
				class="bg-gray-700 hover:bg-gray-800 text-white font-semibold py-3 px-6 rounded-lg border-2 border-gray-600 transition"
			>
				+7 (499) 753-14-18
			</a>
		</div>

		<!-- О компании -->
		<section class="bg-white rounded-lg shadow-sm p-6 md:p-10 mb-8">
			<div class="max-w-4xl mx-auto">
				<h2 class="text-2xl md:text-3xl font-bold text-gray-900 mb-6 text-center">О компании ЕТС</h2>
				<div class="w-16 h-1 bg-orange-600 mx-auto mb-6"></div>
				<div class="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
					<div>
						<p class="text-gray-700 leading-relaxed mb-4">
							Компания «ЕТС» была основана в 2012 году и зарекомендовала себя как надёжный поставщик запчастей для грузового и специализированного транспорта.
						</p>
						<p class="text-gray-700 leading-relaxed mb-4">
							Мы специализируемся на оптовой продаже оригинальных автозапчастей для MAN, IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
						</p>
						<p class="text-gray-700 leading-relaxed">
							Наши филиалы и склады расположены в 10 городах России.
						</p>
					</div>
					<div class="bg-gray-50 rounded-lg p-6">
						<h3 class="text-lg font-bold text-gray-900 mb-4">Филиалы</h3>
						<div class="grid grid-cols-2 gap-2 text-sm text-gray-700">
							<span>Москва</span>
							<span>Санкт-Петербург</span>
							<span>Красноярск</span>
							<span>Новосибирск</span>
							<span>Екатеринбург</span>
							<span>Казань</span>
							<span>Краснодар</span>
							<span>Ростов-на-Дону</span>
						</div>
					</div>
				</div>
			</div>
		</section>

		<!-- Преимущества -->
		<section class="bg-gray-900 rounded-lg shadow-xl p-6 md:p-10 text-white mb-8">
			<div class="max-w-6xl mx-auto">
				<h2 class="text-2xl md:text-3xl font-bold mb-8 text-center">Почему выбирают нас</h2>
				<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
					<article class="bg-white/5 rounded-lg p-5 border border-white/10 hover:bg-white/10 transition">
						<h3 class="font-bold mb-2">Проверенное качество</h3>
						<p class="text-gray-400 text-sm">Работаем только с проверенными поставщиками</p>
					</article>
					<article class="bg-white/5 rounded-lg p-5 border border-white/10 hover:bg-white/10 transition">
						<h3 class="font-bold mb-2">Быстрая доставка</h3>
						<p class="text-gray-400 text-sm">Собственная доставка по Москве и области</p>
					</article>
					<article class="bg-white/5 rounded-lg p-5 border border-white/10 hover:bg-white/10 transition">
						<h3 class="font-bold mb-2">Опытные менеджеры</h3>
						<p class="text-gray-400 text-sm">Помогут подобрать нужную запчасть</p>
					</article>
					<article class="bg-white/5 rounded-lg p-5 border border-white/10 hover:bg-white/10 transition">
						<h3 class="font-bold mb-2">Выгодные цены</h3>
						<p class="text-gray-400 text-sm">Оптовые цены для автопарков</p>
					</article>
				</div>
			</div>
		</section>

		<!-- Статистика -->
		<section class="bg-orange-600 rounded-lg shadow-xl p-6 md:p-10 text-white mb-8">
			<div class="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
				<article>
					<div class="text-4xl font-bold mb-1">12+</div>
					<div class="font-semibold">Лет на рынке</div>
				</article>
				<article>
					<div class="text-4xl font-bold mb-1">15 000+</div>
					<div class="font-semibold">Запчастей в каталоге</div>
				</article>
				<article>
					<div class="text-4xl font-bold mb-1">10</div>
					<div class="font-semibold">Городов присутствия</div>
				</article>
			</div>
		</section>

		<!-- Услуги -->
		<section class="bg-white rounded-lg shadow-sm p-6 md:p-10 mb-8">
			<div class="max-w-6xl mx-auto">
				<h2 class="text-2xl md:text-3xl font-bold text-gray-900 mb-6 text-center">Наши услуги</h2>
				<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
					<a
						routerLink="/layout/remont"
						class="border border-gray-200 rounded-lg p-6 hover:shadow-md hover:border-orange-600 transition block"
					>
						<h3 class="text-lg font-bold text-gray-900 mb-2">Ремонт агрегатов</h3>
						<p class="text-gray-600 text-sm mb-4">
							Ремонт MAN, VOLVO, IVECO, MERCEDES, DAF, SCANIA. Гарантия 6 месяцев.
						</p>
						<span class="text-orange-600 font-semibold text-sm">Узнать подробнее →</span>
					</a>
					<a
						routerLink="/layout/delivery"
						class="border border-gray-200 rounded-lg p-6 hover:shadow-md hover:border-orange-600 transition block"
					>
						<h3 class="text-lg font-bold text-gray-900 mb-2">Доставка</h3>
						<p class="text-gray-600 text-sm mb-4">
							Москва и область, транспортные компании по России.
						</p>
						<span class="text-orange-600 font-semibold text-sm">Подробнее →</span>
					</a>
				</div>
			</div>
		</section>

		<!-- Поставщики -->
		<section class="mb-8">
			<div class="flex justify-between items-center mb-6">
				<h2 class="text-2xl md:text-3xl font-bold text-gray-900">Наши поставщики</h2>
				<a routerLink="/layout/brands" class="text-orange-600 hover:text-orange-700 font-semibold">
					Все поставщики →
				</a>
			</div>
			<div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
				@for (brand of topBrands; track brand.name) {
					<a
						[href]="brand.link"
						target="_blank"
						rel="noopener"
						class="flex items-center justify-center p-4 bg-white rounded-lg border border-gray-100 hover:shadow-md transition"
					>
						<img [src]="brand.src" [alt]="brand.alt" class="max-h-16 w-auto object-contain" />
					</a>
				}
			</div>
		</section>
	`,
})
export class MainPageComponent {
	topBrands = [
		{ name: 'ZF', src: 'https://old.etsgroup.ru/assets/img/brands/zf.png', link: 'https://etsgroup.ru/articles/zf', alt: 'ZF' },
		{ name: 'Sachs', src: 'https://old.etsgroup.ru/assets/img/brands/sachs.png', link: 'https://etsgroup.ru/articles/sachs', alt: 'Sachs' },
		{ name: 'Lemförder', src: 'https://old.etsgroup.ru/assets/img/brands/lemforder.png', link: 'https://etsgroup.ru/articles/lemforder', alt: 'Lemförder' },
		{ name: 'Mahle', src: 'https://old.etsgroup.ru/assets/img/brands/mahle.png', link: 'https://etsgroup.ru/articles/mahle', alt: 'Mahle' },
		{ name: 'INA', src: 'https://old.etsgroup.ru/assets/img/brands/ina.png', link: 'https://etsgroup.ru/articles/ina', alt: 'INA' },
		{ name: 'Diesel Technic', src: 'https://old.etsgroup.ru/assets/img/brands/dt.png', link: 'https://etsgroup.ru/articles/dt', alt: 'Diesel Technic' },
	];
}
