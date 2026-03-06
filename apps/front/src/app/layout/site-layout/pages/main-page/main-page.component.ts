import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { Apollo } from 'apollo-angular';
import { map, catchError, of } from 'rxjs';
import {
	GET_DEPARTMENTS_GEO_QUERY,
	DepartmentsGeoResponse,
} from '@app/shared/graphql/departments/departments.query';
import { GET_USERS } from '@app/shared/graphql/users/users.query';
import { UserOutput } from '@common/back-gql/graphql';
import { GlobalService } from '@common/global-service';
import { GeographyMapComponent } from '../../components/geography-map/geography-map.component';

type DepartmentGeo = DepartmentsGeoResponse['departmentsPublic'][number];

@UntilDestroy()
@Component({
	selector: 'ets-main-page',
	standalone: true,
	imports: [CommonModule, RouterLink, RouterLinkActive, GeographyMapComponent],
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
		<!-- Меню навигации -->
		<!-- <nav>
			<div class="mx-auto max-w-7xl px-4 py-4 md:px-6">
				<div class="flex flex-wrap items-center gap-2 md:gap-4">
					<a
						routerLink="/layout/delivery"
						class="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#22262d] transition hover:text-[#e30613]"
						routerLinkActive="text-[#e30613]"
						[routerLinkActiveOptions]="{ exact: false }"
					>
						Доставка
					</a>
					<a
						routerLink="/layout/remont"
						class="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#22262d] transition hover:text-[#e30613]"
						routerLinkActive="text-[#e30613]"
						[routerLinkActiveOptions]="{ exact: false }"
					>
						Ремонт КПП
					</a>
					<a
						routerLink="/layout/brands"
						class="rounded-lg px-4 py-2.5 text-sm font-semibold text-[#22262d] transition hover:text-[#e30613]"
						routerLinkActive="text-[#e30613]"
						[routerLinkActiveOptions]="{ exact: false }"
					>
						Производители
					</a>
				</div>
			</div>
		</nav> -->

		<!-- Hero: фон по URL + grayscale, контент поверх -->

		

		<section
			class="w-screen relative left-1/2 flex min-h-[500px] max-w-none -translate-x-1/2 flex-col items-center justify-center py-8 overflow-hidden"
		>
			<div
				class="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat  blur-[0px]"
				[style.background-image]="'url(' + heroBgImage + ')'"
			></div>
			<div class="absolute inset-0 z-[1] bg-black/50"></div> 
			<div class="relative z-10 mx-auto flex w-full max-w-[840px] flex-col justify-center gap-4 text-center">
				<!-- Логотип слева + слоган, вторая строка с отступом -->
				<!-- <div class="flex w-full items-center justify-center gap-4 text-left md:gap-6">   
					<svg style='width:140px;' xmlns="http://www.w3.org/2000/svg" version="1.0" viewBox="0 0 326 261"><path fill="#e30613" fill-opacity=".2" d="M123.3 2.7c3.7.2 9.6.2 13 0s.4-.3-6.8-.3c-7.1 0-9.9.1-6.2.3m-13.8 97.8c0 22 .1 30.9.2 19.7.2-11.2.2-29.2 0-40-.1-10.8-.2-1.7-.2 20.3m37.5-8.8 17.9.3.4 7.8.3 7.7v-8l-.1-8h-18.3l-18.2-.1zm-112.7 127c7.1.2 18.3.2 25 0 6.7-.1 1-.3-12.8-.3-13.7 0-19.2.2-12.2.3m24 13c3.2.2 8.1.2 11 0s.3-.3-5.8-.3c-6 0-8.4.1-5.2.3m101 2c3.2.2 8.1.2 11 0s.3-.3-5.8-.3c-6 0-8.4.1-5.2.3m-16.2 22c-.1 2.2-.4 2.3-13.3 2.6l-13.3.3 13.3.2c10.9.2 13.4-.1 13.8-1.3.3-.8.4-2 .1-2.7s-.6-.3-.6.9"/><path fill="#e30613" d="M117 4.4c0 .8.9 4.3 2 7.9 2.5 8 6.3 11.7 11.9 11.7 4.5 0 5.4-.9 10.9-10.7 3.8-6.7 3.9-7.2 2.3-8.7-2.4-2.2-27.1-2.4-27.1-.2m-64 13V29h10.6c16.1 0 20.5 1.7 27.6 10.8 2.3 2.9 7.6 2.9 11.2.1 4.5-3.5 6.6-9 6.5-16.6-.1-10.2-.7-11.5-6.4-14.3-4.8-2.3-6-2.5-27.2-2.8L53 5.8zm100.6 11.2c-1.2 3.1 8.4 9.2 12.6 8 3.8-1 8.9-6.1 8.2-7.9-.9-2.4-19.9-2.5-20.8-.1M25.8 50.1c2.9 5.6 3.7 8.5 4 13.9.5 8-.7 12.2-5.3 19l-3.4 5 22.2-.1c31.8-.1 35.4-.9 40.2-9 1.6-2.7 2-5.2 2-12.4 0-11.2-2.7-17.7-9.1-21.2-3.7-2.2-4.9-2.3-29.1-2.3H22.2zm84.2 50.4V141h62v-16h-43v-17h36V92h-36V76h31.8l4.9-6.8c2.7-3.7 5.3-7.3 5.7-8 .6-.9-5.8-1.2-30.3-1.2H110zM178.7 68l-5.6 8H203v65h19l.2-32.3.3-32.2 9.2-.3 9.2-.3 4.5-6.4C253 59 255.8 60 217.8 60h-33.5zm90.6-7C257.8 63.3 252 71.2 252 84.4c0 10.9 4.1 18.4 11.9 21.9 3.6 1.6 7.3 2.1 18.6 2.4 7.7.2 15 .6 16.2.9 3 .6 4.9 6.5 3.3 10.3-1.9 4.6-4.4 5.1-26 5.1h-20v16h22c12 0 24.2-.5 26.9-1.1 6.7-1.4 11.1-4.5 14.1-9.9 2.1-3.8 2.5-5.8 2.5-13 0-19.6-7.5-24.9-35.6-25-12.3 0-13.9-.9-13.9-7.7 0-7 1.8-7.7 18.6-8.1l14.3-.3 4.6-6.4c7.3-10.3 8.7-9.5-15.1-9.4-11.5.1-22.8.5-25.1.9M6 104.5c0 .2 2 3.3 4.5 6.8 11.3 16.2 11.1 23.4-.8 39.2l-4.6 6 24.7.3c28.6.3 30.7-.1 37.1-7.4 7.1-8 8.9-18.4 5.1-29-2.3-6.6-6-11.8-10.4-14.5-2.8-1.7-5.3-1.9-29.3-1.9-14.5 0-26.3.2-26.3.5m16 68.8c0 .2 1.6 3.1 3.5 6.2 6 10.1 6.2 19.8.4 31.4l-3.5 7.1H48c25 0 25.8-.1 29.1-2.3 4.3-2.8 6.8-7.9 8.1-16.5 1.9-12.3-.7-19.7-8.6-24-2.6-1.4-6.9-1.7-28.8-2-14.2-.2-25.8-.2-25.8.1m66.4 50.2c-6.3 7.3-9.7 8.5-23.9 8.5H53v23.2l22.3-.4c24.9-.3 28-1.1 32.4-7.7 4.3-6.3 2-18.1-4.8-25.3-5.4-5.7-8.5-5.3-14.5 1.7m69.6 4.2-4.2 4.8 5.1.3c2.7.2 7.6.2 10.8 0l5.8-.3-4.6-4.8c-2.6-2.6-5.6-4.7-6.7-4.7-1.2 0-3.8 2-6.2 4.7m-29.4 9.3c-5.6 1.7-9.6 7.7-11.1 16.7l-.7 4.3h26.5l-.5-6.8c-.7-10.1-2.7-13.2-9.8-14.7-.8-.2-2.8.1-4.4.5"/><path fill="#e30613" fill-opacity=".5" d="M32.8 42.7c6.1.2 16.3.2 22.5 0 6.1-.1 1.1-.3-11.3-.3s-17.4.2-11.2.3M145 76l-16.5.6 16.2.2c9.9.1 16.4-.2 16.8-.8.3-.6.5-.9.3-.8s-7.7.5-16.8.8m35.3.7c4.2.2 11.2.2 15.5 0 4.2-.1.7-.3-7.8-.3s-12 .2-7.7.3m42.2.6c-.3.7-.4 15.2-.2 32.2l.2 31 .3-31.7.2-31.7 8.8-.4 8.7-.3-8.8-.2c-6.3-.1-8.9.2-9.2 1.1m61.8-.6c3.7.2 9.7.2 13.5 0 3.7-.2.6-.3-6.8-.3s-10.5.1-6.7.3m-145.1 48c5.9.2 15.8.2 22 0 6.2-.1 1.4-.3-10.7-.3s-17.2.2-11.3.3m126.6 0c5.6.2 14.8.2 20.5 0 5.6-.1 1-.3-10.3-.3s-15.9.2-10.2.3m-244 33c4.6.2 11.8.2 16 0 4.2-.1.5-.3-8.3-.3s-12.3.2-7.7.3M52.4 243c0 6.3.1 8.9.3 5.7.2-3.1.2-8.3 0-11.5-.2-3.1-.3-.5-.3 5.8"/><path fill="#FFF" d="M116.4 159c-1.2.4-3.1 2.1-4.3 3.6-1.9 2.4-2.1 3.9-2.1 14 0 11.1.1 11.4 2.9 14.6 2.7 3.1 3.4 3.3 9.3 3.3 3.5 0 8.2-.4 10.6-.8 3.5-.7 4.2-.6 4.2.7 0 .9-.9 2.5-2 3.6-1.7 1.7-3.3 2-12 2h-10v9h12.5c22.1 0 22.5-.6 22.5-30.4V158l-14.7.1c-8.2 0-15.8.4-16.9.9m18.6 17v8h-13v-16h13zm20.2 1.2.3 19.3h12l.3-13.3c.3-15-.2-14.3 9.5-15.7l4.7-.7v-9.1l-4.1.7c-2.3.4-5.4 1.3-7 2.2-2.7 1.4-2.9 1.3-2.9-.6 0-1.8-.6-2-6.5-2H155zm38.1-17.3c-4.3 2.7-5.6 7.9-5.1 20.4.4 9.4.5 9.8 3.6 13 3.2 3.1 3.4 3.2 14 3.5 19 .7 21.6-1.8 21-20.9-.3-11.4-.4-12-3.1-14.6-2.7-2.7-3.1-2.8-15-3.1-10.8-.2-12.6 0-15.4 1.7M215 178v10h-14v-20h14zm20-4.1c0 14.4.2 16.1 2 18.4 3.9 4.9 14.6 6 21.9 2.2 2.9-1.4 3.1-1.4 4.3.5 1 1.5 2.4 2 6 2h4.8v-39h-12v26.8l-3.2 1c-1.8.6-5.2 1.3-7.5 1.6l-4.3.6v-30h-12zm48 9.6V209h12v-12h8.5c16.4 0 18.8-2.9 18.3-21.1-.3-11.4-.4-12-3.1-14.6-2.5-2.5-3.4-2.8-10-2.8-5.3 0-8 .5-10 1.7-3.3 2.3-3.7 2.2-3.7-.2 0-1.8-.7-2-6-2h-6zm26.8-6.3-.3 10.3h-14l-.3-8.1c-.3-9.1.1-9.8 6.4-11.3 8.8-2.1 8.5-2.4 8.2 9.1"/><path fill-opacity=".5" d="M148.4 176.5c0 10.4.2 14.6.3 9.2.2-5.4.2-13.9 0-19-.1-5.1-.3-.7-.3 9.8m160.8.7-.2 9.8h-12.9l-.4-7.8-.3-7.7v8l.1 8 6.8.3c5 .2 6.9-.1 7.3-1.1.2-.7.3-5.4.1-10.3l-.3-8.9zm-14 25.5-.2 6.2-6.2.4-6.3.3 6.3.2c7.2.2 7.5 0 6.9-7.9l-.3-5.4zm-176.9 7c3.2.2 8.1.2 11 0s.3-.3-5.8-.3c-6 0-8.4.1-5.2.3"/><path fill-opacity=".2" d="M234.4 173c0 8.5.2 12 .3 7.7.2-4.2.2-11.2 0-15.5-.1-4.2-.3-.7-.3 7.8m13-.5c0 8.2.2 11.5.3 7.2.2-4.3.2-11 0-15-.1-4-.3-.5-.3 7.8m14-1.5c0 7.4.1 10.5.3 6.7.2-3.7.2-9.7 0-13.5-.2-3.7-.3-.6-.3 6.8m13 6c0 10.7.2 15.1.3 9.7.2-5.3.2-14.1 0-19.5-.1-5.3-.3-.9-.3 9.8"/></svg>
					<h1 class="min-w-0  text-2xl font-black leading-tight text-white md:text-3xl">
						<span class="text-[#e30613]">Надежность</span> в каждой детали.<br />
						<span class="inline-block "><span class="text-[#e30613]">Уверенность</span> в каждом километре.</span>
					</h1>
				</div> -->

				<!-- Строка 2: текст -->
				<!-- <p class="w-full text-base leading-relaxed text-white md:text-lg">
					С 2012 года поставляем оригинальные и качественные комплектующие для MAN, IVECO,
					DAF, SCANIA, VOLVO, MERCEDES и RVI.
				</p> -->

				<!-- Строка 3: поиск по артикулу -->
				<!-- <div class="w-full">
					<input
						type="search"
						placeholder="Поиск по артикулу, названию, VIN…"
						class="w-full rounded-2xl border border-gray-200 bg-white px-5 py-3.5 text-[#22262d] shadow-sm placeholder:text-gray-400 focus:border-[#e30613] focus:outline-none focus:ring-2 focus:ring-[#e30613]/30"
					/>
				</div> -->

				<!-- <div class="flex flex-wrap justify-center gap-3">
					<a
						href="tel:+74997531418"
						class="rounded-xl border-2 border-white bg-transparent px-6 py-3 text-sm font-semibold text-white transition hover:bg-white hover:text-[#22262d]"
					>
						+7 (499) 753-14-18
					</a>
				</div> -->
			</div>
		</section>

		<div class="relative z-10 -mt-[500px] mx-auto max-w-7xl space-y-10  py-10">


		<nav class="flex flex-wrap items-center justify-center gap-10 px-4">
				<a routerLink="/layout/main" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" [routerLinkActiveOptions]="{ exact: true }" class="font-bold text-white transition hover:text-white/90">Главная</a>
				<a routerLink="/layout/brands" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Бренды</a>
				<a routerLink="/layout/delivery" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Доставка</a>
				<a routerLink="/layout/main" fragment="contacts" class="font-bold text-white transition hover:text-white/90">Контакты</a>
				<a routerLink="/layout/remont" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Ремонт КПП</a>
				<a routerLink="/layout/main" class="font-bold text-white transition hover:text-white/90">Партнерам</a>
			</nav>
			<!-- О компании: сверху текст + «10 городов»; ниже на всю ширину — три блока и география с картой -->
			<section
				class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12"
			>
				

				<!-- Верхняя часть: только текст о компании и блок «В цифрах» -->
				<div class="flex flex-col gap-8 md:flex-row md:items-start md:gap-12">
					<div class="min-w-0 flex-1">
						<span
							class="inline-block rounded-full bg-[#e30613] px-3 py-1 text-xs font-bold uppercase tracking-wider text-white"
						>
							С 2012 года
						</span>
						<h2
							class="mt-4 text-2xl font-black tracking-tight text-[#22262d] md:text-4xl"
						>
							ETS GROUP
						</h2>
						<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
						<p
							class="mt-6 max-w-2xl text-base leading-relaxed text-[#3d4451] md:text-lg"
						>
							ETS Group — ключевой поставщик запасных частей трансмиссии, сцепления и ДВС для грузового транспорта ведущих производителей России, Китая и Европы.
						</p>
					</div>
					<aside
						class="flex shrink-0 flex-col items-center gap-3 px-6 py-5"
					>
						<img
							src="assets/images/main/9.png"
							alt=""
							class="h-20 w-auto object-contain md:h-24"
						/>
						<p class="text-center text-sm font-semibold leading-snug text-[#e30613]">
							Эксперт грузовой<br />трансмиссии
						</p>
					</aside>
				</div>

<!-- Логотипы брендов — под строкой поиска, grayscale -->
<div class="mb-10 mt-10 w-full">
					<div class="grid w-full grid-cols-4 sm:grid-cols-6 lg:grid-cols-9 items-center justify-items-center gap-4">
						@for (logo of heroLogos; track logo.src) {
							<div class="flex min-w-0 max-w-24 items-center justify-center">
								<img
									[src]="logo.src"
									[alt]="logo.alt"
									class="h-auto w-full max-w-full object-contain grayscale opacity-80"
								/>
							</div>
						}
					</div>
				</div>
 
				<!-- Ключевые услуги: только блоки в стиле CTA -->
				<div class="mt-10 w-full border-t border-gray-200/80 pt-10">
					<div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
						@for (service of services; track service.title) {
							<a
								[routerLink]="service.route"
								class="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#22262d]/15 p-6 shadow-xl transition hover:shadow-2xl md:p-8"
								[class.bg-[#22262d]]="!service.inverted"
								[class.bg-white]="service.inverted"
							>
								<div class="relative z-10">
									<h3
										class="text-xl font-black md:text-2xl"
										[class.text-white]="!service.inverted"
										[class.text-[#22262d]]="service.inverted"
									>
										{{ service.title }}
									</h3>
									<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
									<p
										class="mt-5 text-sm leading-relaxed"
										[class.text-gray-300]="!service.inverted"
										[class.text-[#3d4451]]="service.inverted"
									>
										{{ service.description }}
									</p>
								</div>
								<span
									class="relative z-10 mt-6 inline-flex w-fit items-center gap-1 rounded-xl px-5 py-3 text-sm font-semibold transition group-hover:bg-[#c80511]"
									[class.bg-[#e30613]]="!service.inverted"
									[class.text-white]="!service.inverted"
									[class.border]="service.inverted"
									[class.border-[#e30613]]="service.inverted"
									[class.bg-transparent]="service.inverted"
									[class.text-[#e30613]]="service.inverted"
									[class.group-hover:bg-[#e30613]]="service.inverted"
									[class.group-hover:text-white]="service.inverted"
								>
									Подробнее
									<span class="transition group-hover:translate-x-0.5">→</span>
								</span>
							</a>
						}
					</div>
				</div>

				<!-- Склады по всей России: переключатель городов, контакты и сотрудники, карта -->
				<div class="mt-10 w-full border-t border-gray-200/80 pt-10">
					<h3 class="text-xl font-black text-[#22262d] md:text-2xl">
						Склады по всей России
					</h3>
					<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
					<p class="mt-3 text-sm text-[#3d4451]">
						Склады и офисы в крупных регионах России. Работаем с клиентами по всей
						стране.
					</p>

					<!-- Кнопки городов -->
					<div class="mt-6 flex flex-wrap gap-2">
						@for (dept of departments; track dept.id) {
							<button
								type="button"
								(click)="selectedDepartmentId = dept.id"
								class="rounded-xl border px-4 py-2.5 text-sm font-semibold transition"
								[class.border-[#e30613]]="selectedDepartmentId === dept.id"
								[class.bg-[#e30613]]="selectedDepartmentId === dept.id"
								[class.text-white]="selectedDepartmentId === dept.id"
								[class.border-gray-200]="selectedDepartmentId !== dept.id"
								[class.bg-white]="selectedDepartmentId !== dept.id"
								[class.text-[#22262d]]="selectedDepartmentId !== dept.id"
								[class.hover:border-[#e30613]/80]="selectedDepartmentId !== dept.id"
							>
								{{ dept.title }}
							</button>
						}
					</div>

					<!-- Контакты и сотрудники выбранного города -->
					@if (selectedDepartment; as dept) {
						<div class="mt-8 space-y-6">
							<!-- Контакты подразделения — на фоне основного блока, справа кнопка маршрута -->
							<div class="flex flex-wrap items-center  gap-8">
								<div class="w-1/2 flex flex-col space-y-1">
									<h3 class="font-bold text-xl text-[#22262d] ">{{ dept.title }}</h3>
									@if (dept.address) {
										<p class="text-sm text-[#3d4451]" [innerHTML]="sanitizedHtml(dept.address)"></p>
									}
									@if (dept.telephone) {
										<a
											[href]="toTelHref(dept.telephone)"
											class="block text-xl font-bold text-[#e30613] hover:text-[#c80511]"
										>
											{{ dept.telephone }}
										</a>
									}
									@if (dept.email) {
										<a
											[href]="'mailto:' + dept.email"
											class="block text-sm text-[#3d4451] hover:text-[#e30613]"
										>
											{{ dept.email }}
										</a>
									}
									@if (dept.workTime) {
										<p class="text-xs text-gray-500">{{ dept.workTime }}</p>
									}
								</div>
								@if (dept.linkYaNavi || dept.linkYaMap) {
									<a
										[href]="dept.linkYaNavi || dept.linkYaMap || '#'"
										target="_blank"
										rel="noopener noreferrer"
										class="group inline-flex items-center gap-2 rounded-xl border-2 border-[#1a1e24] bg-transparent px-5 py-2.5 text-sm font-semibold text-[#1a1e24] transition hover:bg-[#1a1e24] hover:text-white"
									>
										<svg class="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
											<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
										</svg>
										Построить маршрут
										<span class="transition group-hover:translate-x-0.5">→</span>
									</a>
								}
							</div>

							<!-- Сотрудники (active, show in contacts) — макс. 3 случайных -->
							@if (displayDepartmentUsers.length > 0) {
								<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
									@for (user of displayDepartmentUsers; track user.id) {
											<div
												class="flex items-center gap-4 rounded-xl bg-white p-4 align-middle"
											>
												<img
													[src]="userPhotoUrl(user)"
													[alt]="userDisplayName(user)"
													class="h-20 w-20 shrink-0 rounded-full object-cover bg-gray-100 grayscale"
												/>
												<div class="min-w-0 flex-1">
													<p class="font-semibold text-[#22262d]">{{ userDisplayName(user) }}</p>
													@if (user.email) {
														<a
															[href]="'mailto:' + user.email"
															class="mt-1 block text-sm text-[#3d4451] hover:text-[#e30613]"
														>
															{{ user.email }}
														</a>
													}
												</div>
											</div>
									}
									</div>
							}
						</div>
					}

					<!-- Карта со всеми городами -->
					<div class="mt-8 w-full overflow-hidden rounded-xl border border-gray-200/80">
						<ets-geography-map [cities]="departmentTitles" />
					</div>
				</div>
			</section>

			<!-- Ремонт КПП — в стиле блока СТО, фото grayscale -->
			<section
				class="flex overflow-hidden rounded-2xl bg-white border border-gray-200/80  md:flex-row md:items-center md:px-10 md:py-10"
			>
				<div class="relative flex-1 py-10">
					<h2 class="text-2xl font-black text-[#22262d] md:text-3xl">
						Ремонт КПП
					</h2>
					<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
					<p class="mt-4 max-w-xl text-base leading-relaxed text-[#3d4451]">
						Профессиональный ремонт коробок передач и агрегатов для грузовой и спецтехники.
						MAN, VOLVO, IVECO, MERCEDES, DAF, SCANIA — диагностика, ремонт, гарантия.
					</p>
					<a
						routerLink="/layout/remont"
						class="group mt-6 inline-flex items-center gap-1 rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
					>
						Подробнее
						<span class="transition group-hover:translate-x-0.5">→</span>
					</a>
				</div>
				<div class="relative h-64 shrink-0 overflow-hidden md:h-auto md:min-h-[280px] md:w-[35%]">
					<img
						src="assets/images/main/7.png"
						alt="Ремонт КПП"
						class="h-full w-full object-cover object-center grayscale  rounded-2xl"
					/>
				</div>
			</section>

			<!-- Группы товаров — под блоком О компании, 4 карточки без заголовка -->
			<!-- <div class="w-full">
				<div class="grid w-full gap-6 sm:grid-cols-2 lg:grid-cols-4">
					@for (group of productGroups; track group.title) {
						<a
							[routerLink]="group.route"
							class="group relative flex aspect-square min-h-[200px] overflow-hidden rounded-2xl border border-gray-200/80 transition"
						>
							<img
								[src]="group.image"
								[alt]="group.title"
								class="absolute inset-0 h-full w-full object-cover"
							/>
							<div
								class="absolute inset-x-0 bottom-0 flex items-center justify-center p-4"
							>
								<span
									class="rounded-xl bg-[#22262d] px-5 py-2.5 text-sm font-semibold text-white transition group-hover:bg-[#1a1e24]"
								>
									{{ group.title }}
								</span>
							</div>
						</a>
					}
					<a
						routerLink="/layout/auth/sign-in"
						class="relative flex aspect-square min-h-[200px] items-center justify-center overflow-hidden rounded-2xl border border-[#22262d]/15 bg-[#22262d] p-6 shadow-xl md:p-8"
						style="background-image: linear-gradient(45deg, rgb(32 35 41), rgb(34 38 45 / 81%)), url('assets/images/main/4.png'); background-size: cover; background-position: center;"
					>
						<span
							class="relative z-10 inline-flex rounded-xl border-2 border-[#22262d] bg-[#e30613] px-6 py-3 text-lg font-semibold text-white transition hover:bg-[#c80511]"
						>
							Получить доступ
						</span>
					</a>
				</div>
			</div> -->

			<!-- Два блока: слева картинка, справа ссылки на товары — в одну строку -->
			<div class="mt-10 grid w-full grid-cols-1 gap-6 md:grid-cols-2">
				@for (block of productBlocks; track block.title) {
					<section
						class="flex flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-white md:flex-row md:items-start"
					>
						<div class="relative h-64 shrink-0 overflow-hidden md:h-auto  md:w-[35%]">
							<img
								[src]="block.image"
								[alt]="block.title"
								class="h-full w-full object-cover object-center rounded-t-2xl md:rounded-l-2xl md:rounded-tr-none"
							/>
						</div>
						<div class="relative flex-1 px-6 py-10 "> 
							<h2 class="text-2xl font-black text-[#22262d] md:text-2xl">
								{{ block.title }}
							</h2>
							<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
							<nav class="mt-5 flex flex-col gap-2">
								@for (link of block.links; track link.route) {
									<a
										[routerLink]="link.route"
										class="inline-flex items-center gap-1 text-[#e30613] transition hover:text-[#c80511]"
									>
										{{ link.label }}
										<span>→</span>
									</a>
								}
							</nav>
						</div>
					</section>
				}
			</div>

			<!-- Почему выбирают ETS Group — закомментировано
			<section class="rounded-2xl bg-[#1f2329] p-6 shadow-xl md:p-8">
				<h2 class="text-2xl font-black text-white md:text-3xl">
					Почему выбирают ETS Group
				</h2>
				<div class="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
					@for (benefit of benefits; track benefit.title) {
						<article class="rounded-xl border border-white/10 bg-white/5 p-5">
							<div class="mb-3 h-1.5 w-10 rounded-full bg-[#e30613]"></div>
							<p class="text-base font-semibold text-white">{{ benefit.title }}</p>
							<p class="mt-2 text-sm leading-relaxed text-gray-300">
								{{ benefit.description }}
							</p>
						</article>
					}
				</div>
			</section>
			-->

			<!-- Программы сувениров WIRKSAM — варианты блоков -->
			<div class="space-y-8">
				<!-- Вертикальные варианты — каждый max 1/3 ширины -->
				<div class="grid grid-cols-1 gap-6 md:grid-cols-3 bg-white  rounded-2xl">
					<!-- Вариант 3: Вертикальный — изображение сверху, текст снизу -->
					<section
						class="relative col-span-1 flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#22262d] shadow-xl md:col-span-1"
					>
					<div class="relative h-56 w-full shrink-0 md:h-72">
						<img
							src="assets/images/main/5.png"
							alt="Программы сувениров WIRKSAM"
							class="h-full w-full object-cover object-center"
						/>
						<div
							class="pointer-events-none absolute inset-0"
							style="background: linear-gradient(to bottom, transparent 76%, #22262d 100%);"
						></div>
					</div>
					<div class="flex flex-1 flex-col p-6 md:p-8">
						<h2 class="text-2xl font-black text-white md:text-3xl">
							Программы сувениров WIRKSAM
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-5 max-w-xl text-base leading-relaxed text-gray-300">
							Брендированная одежда и аксессуары для корпоративных программ.
							Куртки, поло, рюкзаки и мерч с логотипами Wirksam и ETS group.
						</p>
						
					</div>
				</section>

					<!-- Большой блок: поставщик WIRKSAM и программа сувениров — текст по центру, padding побольше -->
					<section class="relative col-span-1 flex min-w-0 flex-col items-start justify-center px-8 py-10 text-left md:col-span-2 md:px-12 md:py-14">
						<a
							href="https://wirksam.ru"
							target="_blank"
							rel="noopener"
							class="mb-4 flex w-full justify-center"
						>
							<img
								src="https://wirksam.ru/img/svg/logo.svg"
								alt="WIRKSAM"
								class="h-20 w-auto"
							/>
						</a>
						<h2 class="text-2xl font-black text-[#22262d] md:text-3xl">
							WIRKSAM — закажи и получи больше
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<div class="mt-6 max-w-2xl space-y-4 text-base leading-relaxed text-[#3d4451]">
							<p>
								Партнёр ETS Group <strong class="text-[#22262d]">WIRKSAM</strong> дарит подарки за разовый заказ: фирменный мерч с вашим логотипом — куртки, поло, жилеты, рюкзаки. Плюс розыгрыши айфонов и другой техники. Заказываешь как обычно — получаешь бонусами.
							</p>
							<p>
								Корпоративы, подарки партнёрам, мотивация команды — без лишних трат. Один заказ, одна программа, много приятного.
							</p>
						</div>
						<a
							href="https://etsgroup.ru/articles/wirksam"
							target="_blank"
							rel="noopener"
							class="group mt-6 inline-flex w-fit items-center gap-1 rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Подробнее о программе
							<span class="transition group-hover:translate-x-0.5">→</span>
						</a>
					</section>
				</div>
			</div>

			<!-- Бренды и CTA — два блока в одном ряду -->
			<div class="grid gap-6 lg:grid-cols-2">
				<!-- Бренды и поставщики: компактная карточка -->
				<section
					class="flex flex-col rounded-2xl border border-gray-200/80 bg-white p-6 md:p-8"
				>
					<div class="flex items-center justify-between gap-4">
						<div>
							<h2 class="text-xl font-black text-[#22262d] md:text-2xl">
								Бренды и поставщики
							</h2>
							<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						</div>
						<a
							routerLink="/layout/brands"
							class="group shrink-0 inline-flex items-center gap-1 text-sm font-semibold text-[#e30613] transition hover:text-[#c80511]"
						>
							Все бренды
							<span class="transition group-hover:translate-x-0.5">→</span>
						</a>
					</div>
					<div class="mt-6 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
						@for (brand of topBrands; track brand.name) {
							<a
								[href]="brand.link"
								target="_blank"
								rel="noopener"
								class="flex h-20 items-center justify-center rounded-xl border border-gray-100 bg-[#fafbfc] p-3 transition hover:border-[#e30613]/30 hover:bg-white"
							>
								<img
									[src]="brand.src"
									[alt]="brand.alt"
									class="max-h-10 w-auto object-contain"
								/>
							</a>
						}
					</div>
				</section>

				<!-- Нужна помощь: CTA-карточка -->
				<section
					class="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#22262d]/15 bg-[#22262d] p-6 md:p-8"
					style="background-image: linear-gradient(45deg, rgb(32 35 41), rgb(34 38 45 / 81%)), url('assets/images/main/4.png'); background-size: cover; background-position: center;"
				>
					<div class="relative z-10">
						<h2 class="text-xl font-black text-white md:text-2xl">
							Нужна помощь с подбором?
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-5 max-w-sm text-sm leading-relaxed text-gray-300">
							Оставьте запрос или позвоните — подготовим КП с учётом сроков и
							аналогов.
						</p>
					</div>
					<div class="relative z-10 mt-8 flex flex-wrap gap-3">
						<a
							routerLink="/layout/warehouse"
							class="group inline-flex items-center gap-1 rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Каталог
							<span class="transition group-hover:translate-x-0.5">→</span>
						</a>
						<a
							href="tel:+74997531418"
							class="rounded-xl border border-white/40 bg-transparent px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
						>
							Позвонить
						</a>
					</div>
				</section>
			</div>

			<!-- Специальные условия для СТО -->
			<section
				class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-10"
			>
				<h2 class="text-2xl font-black text-[#22262d] md:text-3xl">
					Специальные условия для СТО
				</h2>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
				<p class="mt-4 max-w-2xl text-base leading-relaxed text-[#3d4451]">
					Выгодные цены, отложенный платёж и приоритетная отгрузка для станций
					технического обслуживания. Работаем с партнёрами на договорной основе.
				</p>
				<a
					routerLink="/layout/warehouse"
					class="group mt-6 inline-flex items-center gap-1 rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
				>
					Узнать условия
					<span class="transition group-hover:translate-x-0.5">→</span>
				</a>
			</section>
		</div>
	`,
})
export class MainPageComponent implements OnInit {
	departments: DepartmentGeo[] = [];
	/** ID выбранного города (по умолчанию Москва) */
	selectedDepartmentId = 1;
	/** Сотрудники по departmentId (active, showInContacts) */
	usersByDepartment: Record<number, UserOutput[]> = {};
	readonly userUrlImg = inject(GlobalService).userImg;

	private readonly apollo = inject(Apollo);
	private readonly sanitizer = inject(DomSanitizer);

	sanitizedHtml(html: string): SafeHtml {
		return this.sanitizer.bypassSecurityTrustHtml(html);
	}

	ngOnInit(): void {
		this.apollo
			.query<DepartmentsGeoResponse>({ query: GET_DEPARTMENTS_GEO_QUERY })
			.pipe(
				map(res => res.data?.departmentsPublic ?? []),
				catchError(() => of([])),
			)
			.pipe(untilDestroyed(this))
			.subscribe(list => {
				this.departments = list;
				// Если выбранного города нет в списке, выбрать первый
				if (list.length > 0 && !list.some(d => d.id === this.selectedDepartmentId)) {
					this.selectedDepartmentId = list[0].id;
				}
			});

		this.apollo
			.query<{ users: UserOutput[] }>({
				query: GET_USERS,
				variables: {
					filter: { active: true, showInContacts: true },
				},
				fetchPolicy: 'network-only',
			})
			.pipe(
				map(res => res.data?.users ?? []),
				catchError(() => of([])),
			)
			.pipe(untilDestroyed(this))
			.subscribe(users => {
				const next: Record<number, UserOutput[]> = {};
				for (const u of users) {
					const deptId =
						u.departmentId ?? (u.department != null ? Number((u.department as { id?: number }).id) : null);
					if (deptId == null) continue;
					if (u.showInListManager === false) continue;
					next[deptId] = next[deptId] ?? [];
					next[deptId].push(u);
				}
				this.usersByDepartment = next;
			});
	}

	get departmentTitles(): string[] {
		return this.departments.map(d => d.title).filter((t): t is string => Boolean(t));
	}

	get selectedDepartment(): DepartmentGeo | undefined {
		return this.departments.find(d => d.id === this.selectedDepartmentId);
	}

	get selectedDepartmentUsers(): UserOutput[] {
		return this.usersByDepartment[this.selectedDepartmentId] ?? [];
	}

	/** До 3 случайных сотрудников подразделения (кеш по выбранному городу) */
	private _displayUsersCache: { deptId: number; userIds: string; users: UserOutput[] } | null = null;
	get displayDepartmentUsers(): UserOutput[] {
		const users = this.selectedDepartmentUsers;
		if (!users.length) return [];
		const key = users.map(u => u.id).join(',');
		if (this._displayUsersCache?.deptId === this.selectedDepartmentId && this._displayUsersCache.userIds === key) {
			return this._displayUsersCache.users;
		}
		const shuffled = [...users].sort(() => Math.random() - 0.5);
		const result = shuffled.slice(0, 3);
		this._displayUsersCache = { deptId: this.selectedDepartmentId, userIds: key, users: result };
		return result;
	}

	userPhotoUrl(user: UserOutput): string {
		const accountId = user.accountId;
		if (accountId != null) return `${this.userUrlImg}${accountId}.jpg`;
		const path = (user as { photoFile?: { filepath?: string } }).photoFile?.filepath;
		if (path) return `https://api.etsgroup.ru/${path}`;
		// Заглушка: серый круг
		return "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Ccircle fill='%23e5e7eb' cx='32' cy='32' r='32'/%3E%3C/svg%3E";
	}

	userName(user: UserOutput): string {
		const n = [user.name, user.secondName].filter(Boolean).join(' ');
		return n || 'Сотрудник';
	}

	/** Фамилия Имя для отображения в карточке (lastName + name) */
	userDisplayName(user: UserOutput): string {
		const parts = [user.lastName, user.name].filter(Boolean).map(String);
		return parts.length ? parts.join(' ') : this.userName(user);
	}

	toTelHref(phone: string | number | null | undefined): string {
		if (phone == null || phone === '') return '#';
		return 'tel:' + String(phone).replace(/\D/g, '');
	}

	readonly heroBgImage = 'assets/images/main/warehouse.jpg';

	readonly heroLogos = [
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg1.png', alt: 'MAN' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg2.png', alt: 'IVECO' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg3.png', alt: 'DAF' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg4.png', alt: 'SCANIA' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg5.png', alt: 'VOLVO' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg6.png', alt: 'MERCEDES' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg7.png', alt: 'RVI' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg8.png', alt: 'Brand' },
		{ src: 'https://old.etsgroup.ru/assets/img/logos/lg9.png', alt: 'Brand' },
	];

	readonly productGroups = [
		{
			title: 'Ремкомплекты',
			description: 'Фильтры, масла, ремни, насосы и комплектующие для двигателей.',
			image: 'assets/images/main/1.png',
			route: '/layout/warehouse',
			linkText: 'В каталог',
		},
		{
			title: 'Сцепления',
			description: 'Сцепления, суппорты, колодки, подшипники и элементы подвески.',
			image: 'assets/images/main/2.png',
			route: '/layout/warehouse',
			linkText: 'В каталог',
		},
		{
			title: 'Запчасти КПП',
			description: 'Профессиональный ремонт узлов и агрегатов грузовой техники.',
			image: 'assets/images/main/3.png',
			route: '/layout/remont',
			linkText: 'Подробнее',
		},
	];

	/** Два блока: слева картинка, справа ссылки на товары (сцепления и редукторы, КПП) */
	readonly productBlocks = [
		{
			title: 'Сцепления и редукторы',
			image: 'assets/images/main/12.png',
			links: [
				{ label: 'Диски', route: '/layout/warehouse' },
				{ label: 'Корзины', route: '/layout/warehouse' },
				{ label: 'Выжимные подшипники', route: '/layout/warehouse' },
				{ label: 'Комплекты в сборе', route: '/layout/warehouse' },
			
			],
		},
		{
			title: 'КПП',
			image: 'assets/images/main/11.png',
			links: [
				{ label: 'Зубчатые колеса', route: '/layout/warehouse' },
				{ label: 'Муфты синхронизаторов', route: '/layout/warehouse' },
				{ label: 'Валы', route: '/layout/warehouse' },
				{ label: 'Кольца синхронизаторов', route: '/layout/warehouse' },
				
			],
		},
	];

	readonly services = [
		{
			title: 'Оптовые поставки запчастей',
			description: 'Оригинальные детали и проверенные аналоги для коммерческого транспорта.',
			route: '/layout/warehouse',
		},
		{
			title: 'Ремонт агрегатов',
			description: 'Профессиональный ремонт узлов MAN, VOLVO, IVECO, MERCEDES, DAF и SCANIA.',
			route: '/layout/remont',
		},
		{
			title: 'Склады по всей стране',
			description: 'Оперативная отгрузка по Москве, области и в регионы через ТК.',
			route: '/layout/delivery',
			inverted: true,
		},
	];

	readonly benefits = [
		{
			title: 'Проверенные поставщики',
			description:
				'Работаем только с надежными производителями и официальными дистрибьюторами.',
		},
		{
			title: 'Сильная экспертиза',
			description:
				'Менеджеры быстро подбирают позиции под VIN, артикул или техническое задание.',
		},
		{
			title: 'Прозрачные сроки',
			description:
				'Показываем реальные остатки и сроки поставки, чтобы вы планировали без рисков.',
		},
		{
			title: 'Гибкие условия',
			description:
				'Формируем выгодные оптовые предложения для автопарков и партнерских сервисов.',
		},
	];

	topBrands = [
		{
			name: 'ZF',
			src: 'https://old.etsgroup.ru/assets/img/brands/zf.png',
			link: 'https://etsgroup.ru/articles/zf',
			alt: 'ZF',
		},
		{
			name: 'Sachs',
			src: 'https://old.etsgroup.ru/assets/img/brands/sachs.png',
			link: 'https://etsgroup.ru/articles/sachs',
			alt: 'Sachs',
		},
		{
			name: 'Lemförder',
			src: 'https://old.etsgroup.ru/assets/img/brands/lemforder.png',
			link: 'https://etsgroup.ru/articles/lemforder',
			alt: 'Lemförder',
		},
		{
			name: 'Mahle',
			src: 'https://old.etsgroup.ru/assets/img/brands/mahle.png',
			link: 'https://etsgroup.ru/articles/mahle',
			alt: 'Mahle',
		},
		{
			name: 'INA',
			src: 'https://old.etsgroup.ru/assets/img/brands/ina.png',
			link: 'https://etsgroup.ru/articles/ina',
			alt: 'INA',
		},
		{
			name: 'Diesel Technic',
			src: 'https://old.etsgroup.ru/assets/img/brands/dt.png',
			link: 'https://etsgroup.ru/articles/dt',
			alt: 'Diesel Technic',
		},
	];
}
