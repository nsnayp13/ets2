import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { UntilDestroy, untilDestroyed } from '@ngneat/until-destroy';
import { Apollo } from 'apollo-angular';
import { map, catchError, of } from 'rxjs';
import {
	GET_DEPARTMENTS_GEO_QUERY,
	DepartmentsGeoResponse,
} from '@app/shared/graphql/departments/departments.query';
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
		<nav>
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
		</nav>

		<!-- Hero: узкий контейнер по центру, компактные отступы -->
		<section
			class="relative left-1/2 flex min-h-[500px] w-screen max-w-none -translate-x-1/2 flex-col items-center justify-center  py-8"
		>
			<div class="mx-auto flex w-full max-w-[840px] flex-col items-center gap-4 text-center">
				<!-- Строка 1: логотип и заголовок по центру, меньше расстояние -->
				<div class="flex w-full items-center justify-center gap-4">
					<div class="flex shrink-0 items-center" style="width: 40%;">
						<img
							src="assets/images/logo.jpg"
							alt="ETS group"
							class="mx-auto h-24 w-auto max-w-full object-contain md:h-28"
						/>
					</div>
					<div class="min-w-0 shrink-0 text-left" style="width: 60%;">
						<h1 class="text-4xl font-black leading-tight text-[#22262d] ">
							Запчасти для грузовой и спецтехники
							<span class="text-[#e30613]">с гарантией</span>
							и точным подбором
						</h1>
					</div>
				</div>

				<!-- Строка 2: текст -->
				<p class="w-full text-base leading-relaxed text-[#3d4451] md:text-lg">
					С 2012 года поставляем оригинальные и качественные комплектующие для MAN, IVECO,
					DAF, SCANIA, VOLVO, MERCEDES и RVI.
				</p>

				<!-- Строка 3: поиск по артикулу -->
				<div class="w-full">
					<input
						type="search"
						placeholder="Поиск по артикулу, названию, VIN…"
						class="w-full rounded-2xl border border-gray-200 bg-white px-5 py-3.5 text-[#22262d] shadow-sm placeholder:text-gray-400 focus:border-[#e30613] focus:outline-none focus:ring-2 focus:ring-[#e30613]/30"
					/>
				</div>

				<div class="flex flex-wrap justify-center gap-3">
					<a
						routerLink="/layout/warehouse"
						class="rounded-xl bg-[#e30613] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#e30613]/25 transition hover:bg-[#c80511]"
					>
						Перейти в каталог
					</a>
					<a
						href="tel:+74997531418"
						class="rounded-xl border-2 border-[#22262d] bg-transparent px-6 py-3 text-sm font-semibold text-[#22262d] transition hover:bg-[#22262d] hover:text-white"
					>
						+7 (499) 753-14-18
					</a>
				</div>
			</div>
		</section>

		<div class="mx-auto max-w-7xl space-y-10 px-4 py-8 md:px-6">
			<!-- О компании: сверху текст + «10 городов»; ниже на всю ширину — три блока и география с картой -->
			<section
				class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12"
			>
				<!-- Логотипы брендов — под строкой поиска, grayscale -->
				<div class="mb-10 w-full">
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
							О компании
						</h2>
						<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
						<p
							class="mt-6 max-w-2xl text-base leading-relaxed text-[#3d4451] md:text-lg"
						>
							ETS Group развивает оптовые поставки автозапчастей и сервисные решения
							для коммерческого транспорта. Поддерживаем стабильное наличие
							востребованных позиций и помогаем клиентам быстро закрывать потребности
							по номенклатуре.
						</p>
						<p class="mt-4 text-base leading-relaxed text-[#3d4451]">
							Команда менеджеров и технических специалистов сопровождает сделку на
							каждом этапе: подбор, согласование аналогов, проверка совместимости и
							организация логистики.
						</p>
					</div>
					<aside
						class="flex shrink-0 flex-col gap-4 rounded-xl border border-[#22262d]/10 bg-[#f8f9fa] px-6 py-5 shadow-sm"
					>
						<p class="text-sm font-semibold uppercase tracking-wider text-[#22262d]">
							В цифрах
						</p>
						<p class="text-3xl font-black text-[#e30613]">{{ departments.length }}</p>
						<p class="text-sm text-[#3d4451]">городов присутствия</p>
					</aside>
				</div>

				<!-- Группы товаров -->
				<div class="mt-10 w-full border-t border-gray-200/80 pt-10">
					<h3 class="text-xl font-black text-[#22262d] md:text-2xl">
						Группы товаров
					</h3>
					<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
					<p class="mt-3 text-sm text-[#3d4451]">
						Запчасти и решения для грузовой и спецтехники
					</p>
					<div class="mx-auto mt-6 grid w-full max-w-[80%] gap-6 sm:grid-cols-2 lg:grid-cols-3">
						@for (group of productGroups; track group.title) {
							<a
								[routerLink]="group.route"
								class="group relative flex aspect-square min-h-[200px] overflow-hidden rounded-2xl border border-gray-200/80 shadow-xl transition hover:shadow-2xl"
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
										class="rounded-xl bg-[#22262d] px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition group-hover:bg-[#1a1e24]"
									>
										{{ group.title }}
									</span>
								</div>
							</a>
						}
					</div>

					<!-- География присутствия + карта России (SVG) -->
					<div class="mt-10 w-full">
						<h3 class="text-xl font-black text-[#22262d] md:text-2xl">
							География присутствия
						</h3>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-3 text-sm text-[#3d4451]">
							Склады и офисы в крупных регионах России. Работаем с клиентами по всей
							стране.
						</p>
						<!-- Контакты подразделений из GQL -->
						<div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							@for (dept of departments; track dept.id) {
								<div
									class="rounded-xl border border-gray-200/80 bg-[#fafbfc] p-4 transition hover:border-[#e30613]/40"
								>
									<p class="font-bold text-[#22262d]">{{ dept.title }}</p>
									@if (dept.address) {
										<p class="mt-2 text-sm text-[#3d4451]">{{ dept.address }}</p>
									}
									@if (dept.telephone) {
										<a
											[href]="toTelHref(dept.telephone)"
											class="mt-1 block text-sm font-medium text-[#e30613] hover:underline"
										>
											{{ dept.telephone }}
										</a>
									}
									@if (dept.email) {
										<a
											[href]="'mailto:' + dept.email"
											class="mt-0.5 block text-sm text-[#3d4451] hover:text-[#e30613]"
										>
											{{ dept.email }}
										</a>
									}
									@if (dept.workTime) {
										<p class="mt-1 text-xs text-gray-500">{{ dept.workTime }}</p>
									}
								</div>
							}
						</div>
						<!-- Яндекс.Карта — география присутствия (чёрно-красная стилизация) -->
						<div class="mt-6 w-full overflow-hidden rounded-xl border border-gray-200/80">
							<ets-geography-map [cities]="departmentTitles" />
						</div>
					</div>
				</div>
			</section>

			<!-- Ключевые услуги: нумерованные карточки, разная подача -->
			<section
				class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-10"
			>
				<h2 class="text-2xl font-black text-[#22262d] md:text-3xl">Ключевые услуги</h2>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
				<p class="mt-4 text-sm text-[#3d4451]">
					Комплексный подход к снабжению и обслуживанию
				</p>
				<div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
					@for (service of services; track service.title; let i = $index) {
						<a
							[routerLink]="service.route"
							class="group relative flex flex-col rounded-xl border border-gray-200/80 bg-[#fafbfc] p-6 transition hover:border-[#e30613]/40 hover:bg-white hover:shadow-lg"
							[class.lg:col-span-1]="true"
						>
							<span
								class="absolute right-4 top-4 text-2xl font-black tabular-nums text-[#22262d]/10"
							>
								{{ i + 1 | number: '2.0-0' }}
							</span>
							<p class="text-lg font-bold text-[#22262d]">{{ service.title }}</p>
							<p class="mt-3 flex-1 text-sm leading-relaxed text-[#3d4451]">
								{{ service.description }}
							</p>
							<span
								class="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-[#e30613]"
							>
								Подробнее
								<span class="transition group-hover:translate-x-0.5">→</span>
							</span>
						</a>
					}
				</div>
			</section>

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
					class="mt-6 inline-flex rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
				>
					Узнать условия
				</a>
			</section>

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

			<!-- Программы сувениров WIRKSAM — варианты блоков -->
			<div class="space-y-8">
				<p class="text-sm font-semibold uppercase tracking-wider text-gray-400">
					Варианты блока «Программы сувениров WIRKSAM» — выберите один
				</p>

				<!-- Вариант 1: Горизонтальный — текст слева, изображение справа -->
				<section
					class="relative flex overflow-hidden rounded-2xl bg-[#22262d] shadow-xl md:flex-row md:items-center"
				>
					<div class="relative flex-1 p-6 md:p-10">
						<span class="absolute right-4 top-4 rounded bg-white/10 px-2 py-1 text-xs text-gray-400"
							>1. Горизонтальный</span
						>
						<h2 class="text-2xl font-black text-white md:text-3xl">
							Программы сувениров WIRKSAM
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div> 
						<p class="mt-5 max-w-xl text-base leading-relaxed text-gray-300">
							Брендированная одежда и аксессуары для корпоративных программ.
							Куртки, поло, рюкзаки и мерч с логотипами Wirksam и ETS group.
						</p>
						<a
							href="https://etsgroup.ru/articles/wirksam"
							target="_blank"
							rel="noopener"
							class="mt-6 inline-flex rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Подробнее
						</a>
					</div>
					<div class="relative h-64 shrink-0 md:h-auto md:min-h-[280px] md:w-[35%]">
						<img
							src="assets/images/main/5.png"
							alt="Программы сувениров WIRKSAM"
							class="h-full w-full object-cover object-center"
						/>
					</div>
				</section>

				<!-- Вариант 2: Горизонтальный — изображение слева, текст справа -->
				<section
					class="relative flex overflow-hidden rounded-2xl bg-[#22262d] shadow-xl md:flex-row-reverse md:items-center"
				>
					<div class="relative flex-1 p-6 md:p-10 md:pl-12">
						<span class="absolute right-4 top-4 rounded bg-white/10 px-2 py-1 text-xs text-gray-400"
							>2. Горизонтальный (инверсия)</span
						>
						<h2 class="text-2xl font-black text-white md:text-3xl">
							Программы сувениров WIRKSAM
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-5 max-w-xl text-base leading-relaxed text-gray-300">
							Брендированная одежда и аксессуары для корпоративных программ.
							Куртки, поло, рюкзаки и мерч с логотипами Wirksam и ETS group.
						</p>
						<a
							href="https://etsgroup.ru/articles/wirksam"
							target="_blank"
							rel="noopener"
							class="mt-6 inline-flex rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Подробнее
						</a>
					</div>
					<div class="relative h-64 shrink-0 md:h-auto md:min-h-[280px] md:w-[35%]">
						<img
							src="assets/images/main/5.png"
							alt="Программы сувениров WIRKSAM"
							class="h-full w-full object-cover object-center"
						/>
					</div>
				</section>

				<!-- Вертикальные варианты — каждый max 1/3 ширины -->
				<div class="grid grid-cols-1 gap-6 md:grid-cols-3">
					<!-- Вариант 3: Вертикальный — изображение сверху, текст снизу -->
					<section
						class="relative col-span-1 flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#22262d] shadow-xl md:col-span-1"
					>
						<span class="absolute right-4 top-4 z-10 rounded bg-white/10 px-2 py-1 text-xs text-gray-400"
							>3. Вертикальный (фото сверху)</span
						>
					<div class="relative h-56 w-full shrink-0 md:h-72">
						<img
							src="assets/images/main/5.png"
							alt="Программы сувениров WIRKSAM"
							class="h-full w-full object-cover object-center"
						/>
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
						<a
							href="https://etsgroup.ru/articles/wirksam"
							target="_blank"
							rel="noopener"
							class="mt-6 inline-flex w-fit rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Подробнее
						</a>
					</div>
				</section>

					<!-- Вариант 4: Вертикальный — текст сверху, изображение снизу -->
					<section
						class="relative col-span-1 flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#22262d] shadow-xl md:col-span-1"
					>
						<span class="absolute right-4 top-4 z-10 rounded bg-white/10 px-2 py-1 text-xs text-gray-400"
							>4. Вертикальный (текст сверху)</span
						>
					<div class="flex flex-1 flex-col p-6 md:p-8">
						<h2 class="text-2xl font-black text-white md:text-3xl">
							Программы сувениров WIRKSAM
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-5 max-w-xl text-base leading-relaxed text-gray-300">
							Брендированная одежда и аксессуары для корпоративных программ.
							Куртки, поло, рюкзаки и мерч с логотипами Wirksam и ETS group.
						</p>
						<a
							href="https://etsgroup.ru/articles/wirksam"
							target="_blank"
							rel="noopener"
							class="mt-6 inline-flex w-fit rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Подробнее
						</a>
					</div>
					<div class="relative h-56 w-full shrink-0 md:h-72">
						<img
							src="assets/images/main/5.png"
							alt="Программы сувениров WIRKSAM"
							class="h-full w-full object-cover object-center"
						/>
					</div>
				</section>
				</div>
			</div>

			<!-- Бренды и CTA — два блока в одном ряду -->
			<div class="grid gap-6 lg:grid-cols-2">
				<!-- Бренды и поставщики: компактная карточка -->
				<section
					class="flex flex-col rounded-2xl border border-gray-200/80 bg-white p-6 shadow-xl md:p-8"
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
							class="shrink-0 text-sm font-semibold text-[#e30613] transition hover:text-[#c80511]"
						>
							Все бренды →
						</a>
					</div>
					<div class="mt-6 grid flex-1 grid-cols-2 gap-3 sm:grid-cols-3">
						@for (brand of topBrands; track brand.name) {
							<a
								[href]="brand.link"
								target="_blank"
								rel="noopener"
								class="flex h-20 items-center justify-center rounded-xl border border-gray-100 bg-[#fafbfc] p-3 transition hover:border-[#e30613]/30 hover:bg-white hover:shadow-md"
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
					class="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#22262d]/15 bg-[#22262d] p-6 shadow-xl md:p-8"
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
							class="rounded-xl bg-[#e30613] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c80511]"
						>
							Каталог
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
		</div>
	`,
})
export class MainPageComponent implements OnInit {
	departments: DepartmentGeo[] = [];
	private readonly apollo = inject(Apollo);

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
			});
	}

	get departmentTitles(): string[] {
		return this.departments.map(d => d.title).filter((t): t is string => Boolean(t));
	}

	toTelHref(phone: string | null | undefined): string {
		if (!phone) return '#';
		return 'tel:' + phone.replace(/\D/g, '');
	}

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
			title: 'Двигатель и силовая передача',
			description: 'Фильтры, масла, ремни, насосы и комплектующие для двигателей.',
			image: 'assets/images/main/1.png',
			route: '/layout/warehouse',
			linkText: 'В каталог',
		},
		{
			title: 'Ходовая часть и тормоза',
			description: 'Сцепления, суппорты, колодки, подшипники и элементы подвески.',
			image: 'assets/images/main/2.png',
			route: '/layout/warehouse',
			linkText: 'В каталог',
		},
		{
			title: 'Ремонт агрегатов',
			description: 'Профессиональный ремонт узлов и агрегатов грузовой техники.',
			image: 'assets/images/main/3.png',
			route: '/layout/remont',
			linkText: 'Подробнее',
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
			title: 'Логистика и доставка',
			description: 'Оперативная отгрузка по Москве, области и в регионы через ТК.',
			route: '/layout/delivery',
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
