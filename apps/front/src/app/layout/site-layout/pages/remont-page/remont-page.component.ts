import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ImgComponent } from '@ui/components/img/img.component';

@Component({
	selector: 'app-remont-page',
	standalone: true,
	imports: [CommonModule, RouterLink, RouterLinkActive, ImgComponent],
	styles: [
		`
			:host h1,
			:host h2,
			:host h3,
			:host h4 {
				font-family: 'Exo 2', sans-serif;
			}
		`,
	],
	template: `
		<!-- Hero: фон баннера ремонта, контент поверх -->
		<section
			class="w-screen relative left-1/2 flex min-h-[500px] max-w-none -translate-x-1/2 flex-col items-center justify-center py-8 overflow-hidden"
		>
			<div
				class="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat"
				style="background-image: url('https://siteapi.etsgroup.ru/media/images/site/remont/Банер_верхний.jpg');"
			></div>
			<div class="absolute inset-0 z-[1] bg-black/50"></div>
		</section>

		<div class="relative z-10 -mt-[500px] mx-auto max-w-7xl space-y-10 py-10">
			<nav class="flex flex-wrap items-center justify-center gap-10 px-4">
				<a routerLink="/layout/main" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" [routerLinkActiveOptions]="{ exact: true }" class="font-bold text-white transition hover:text-white/90">Главная</a>
				<a routerLink="/layout/brands" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Бренды</a>
				<a routerLink="/layout/delivery" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Доставка</a>
				<a routerLink="/layout/main" fragment="contacts" class="font-bold text-white transition hover:text-white/90">Контакты</a>
				<a routerLink="/layout/remont" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Ремонт КПП</a>
				<a routerLink="/layout/main" class="font-bold text-white transition hover:text-white/90">Партнерам</a>
			</nav>

			<!-- О ремонте: бейдж, заголовок, текст -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<span class="inline-block rounded-full bg-[#e30613] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white">
					Более 11 лет
				</span>
				<h1 class="mt-4 text-2xl font-black tracking-tight text-[#22262d] md:text-4xl">
					Ремонт КПП и агрегатов
				</h1>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
				<p class="mt-6 max-w-2xl text-base leading-relaxed text-[#3d4451] md:text-lg">
					Наша компания больше 11 лет успешно занимается поставкой запасных частей и
					осуществляет комплексный ремонт агрегатной продукции европейского производства:
					MAN, VOLVO TRUCKS, IVECO, MERCEDES-BENZ, DAF, SCANIA, FORD TRUCKS, RENAULT и др.
				</p>
			</section>

			<!-- Плюсы работы с нами: карточки в стиле main-page -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<h2 class="text-xl font-black text-[#22262d] md:text-2xl">
					Плюсы работы с нами
				</h2>
				<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
				<div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
					@for (item of items; track item.name) {
						<div class="flex flex-col gap-4 rounded-2xl border border-[#22262d]/15 p-6 shadow-xl transition hover:shadow-2xl md:p-6">
							<div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#fafbfc]">
								<lib-img [src]="item.imgSrc" height="48px" width="48px" objectFit="contain"></lib-img>
							</div>
							<p class="text-sm leading-relaxed text-[#3d4451]">
								{{ item.name }}
							</p>
						</div>
					}
				</div>
			</section>

			<!-- Фотографии и видео наших работ -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<h2 class="text-center text-xl font-black text-[#22262d] md:text-2xl">
					Фотографии и видео наших работ
				</h2>
				<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613] mx-auto"></div>
				<div class="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
					<lib-img
						[isEtsImgBox]="true"
						src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 1.jpg"
						class="w-full cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80"
					></lib-img>
					<lib-img
						[isEtsImgBox]="true"
						src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 2.jpg"
						class="w-full cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80"
					></lib-img>
					<lib-img
						[isEtsImgBox]="true"
						src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 3.jpg"
						class="w-full cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80"
					></lib-img>
					<lib-img
						[isEtsImgBox]="true"
						src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 4.jpg"
						class="w-full cursor-pointer overflow-hidden rounded-2xl border border-gray-200/80"
					></lib-img>
				</div>
			</section>

			<!-- Наши сервисы: CTA с телефоном -->
			<section
				class="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#22262d]/15 bg-[#22262d] p-6 md:p-8"
				style="background-image: linear-gradient(45deg, rgb(32 35 41), rgb(34 38 45 / 81%)), url('assets/images/main/4.png'); background-size: cover; background-position: center;"
			>
				<div class="relative z-10">
					<h2 class="text-xl font-black text-white md:text-2xl">
						Наши сервисы
					</h2>
					<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
					<p class="mt-5 max-w-sm text-sm leading-relaxed text-gray-300">
						Свяжитесь с нами для консультации и записи на ремонт.
					</p>
				</div>
				<div class="relative z-10 mt-8">
					<a
						href="tel:+79661726678"
						class="group inline-flex items-center gap-2 rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
					>
						+7 (966) 172 66 78
						<span class="transition group-hover:translate-x-0.5">→</span>
					</a>
				</div>
			</section>
		</div>
	`,
})
export class RemontPageComponent {
	items = [
		{ name: 'Сертифицированные мастера с опытом работы более 11 лет и подтвержденной квалификацией', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Быстрая очередь (при условии согласования со стороны клиента: разбор / дефектовка / утверждение / сборка)', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Делаем фото и видео фиксацию неисправности агрегата', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Бесплатная доставка снятого агрегата от клиента до нашего сервиса и обратно', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'В наличии самый широкий ассортимент запасных частей для грузовой трансмиссии в России', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Осуществляем доставку транспортной компанией снятых агрегатов из других регионов', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Гарантия на работы и запчасти 6 месяцев', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
		{ name: 'Полный комплект закрывающих документов!', imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png' },
	];
}
