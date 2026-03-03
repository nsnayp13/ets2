import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
	selector: 'ets-main-page',
	standalone: true,
	imports: [CommonModule, RouterLink],
	template: `
		<!-- Hero: узкий контейнер по центру, компактные отступы -->
		<section
			class="relative left-1/2 flex min-h-[500px] w-screen max-w-none -translate-x-1/2 items-center justify-center bg-[#f8f9fa] py-8 "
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

		<!-- Типографичные пары: серрифы и редакционные шрифты -->
		<section class="border-b border-gray-200 bg-white px-4 py-8 md:px-6">
			<div class="mx-auto max-w-3xl space-y-10">
				<h2 class="text-lg font-semibold text-gray-500">
					Типографичные пары: заголовок + текст
				</h2>

				<!-- Пара 1 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 1 — Unbounded + Fira Sans
					</p>
					<p
						class="pair-1-heading text-2xl font-semibold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-1-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>

				<!-- Пара 2 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 2 — Rampart One + Lato
					</p>
					<p
						class="pair-2-heading text-2xl font-bold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-2-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>

				<!-- Пара 3 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 3 — Exo 2 + Open Sans
					</p>
					<p
						class="pair-3-heading text-2xl font-semibold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-3-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>

				<!-- Пара 4 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 4 — Orbitron + Roboto
					</p>
					<p
						class="pair-4-heading text-2xl font-semibold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-4-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>

				<!-- Пара 5 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 5 — Righteous + Karla
					</p>
					<p
						class="pair-5-heading text-2xl font-semibold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-5-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>

				<!-- Пара 6 -->
				<div class="rounded-xl border border-gray-200 bg-gray-50/50 p-6">
					<p class="mb-3 text-xs font-medium uppercase tracking-wider text-gray-400">
						Пара 6 — Archivo Black + Source Sans 3
					</p>
					<p
						class="pair-6-heading text-2xl font-semibold leading-tight text-[#22262d] md:text-3xl"
					>
						Запчасти для грузовой и спецтехники
						<span class="text-[#e30613]">с гарантией</span>
						и точным подбором
					</p>
					<p class="pair-6-text mt-3 text-base leading-relaxed text-[#3d4451]">
						С 2012 года поставляем оригинальные и качественные комплектующие для MAN,
						IVECO, DAF, SCANIA, VOLVO, MERCEDES и RVI.
					</p>
				</div>
			</div>
		</section>

		<div class="mx-auto max-w-7xl space-y-10 px-4 py-8 md:px-6">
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
						<p class="text-3xl font-black text-[#e30613]">10</p>
						<p class="text-sm text-[#3d4451]">городов присутствия</p>
					</aside>
				</div>

				<!-- Ниже — на всю ширину: три блока и география с картой -->
				<div class="mt-10 w-full border-t border-gray-200/80 pt-10">
					<div class="grid w-full grid-cols-3 gap-5">
						<a
							routerLink="/layout/warehouse"
							class="flex aspect-square min-h-[140px] flex-col items-center justify-center rounded-2xl border-2 border-gray-200/80 bg-[#f8f9fa] px-4 py-6 transition hover:border-[#e30613]/60 hover:bg-[#fff5f6] hover:shadow-lg"
						>
							<div class="mb-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
							<span class="text-center text-lg font-bold text-[#22262d]">
								Сцепление
							</span>
						</a>
						<a
							routerLink="/layout/warehouse"
							class="flex aspect-square min-h-[140px] flex-col items-center justify-center rounded-2xl border-2 border-gray-200/80 bg-[#f8f9fa] px-4 py-6 transition hover:border-[#e30613]/60 hover:bg-[#fff5f6] hover:shadow-lg"
						>
							<div class="mb-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
							<span class="text-center text-lg font-bold text-[#22262d]">
								Ремкомплекты
							</span>
						</a>
						<a
							routerLink="/layout/remont"
							class="flex aspect-square min-h-[140px] flex-col items-center justify-center rounded-2xl border-2 border-gray-200/80 bg-[#f8f9fa] px-4 py-6 transition hover:border-[#e30613]/60 hover:bg-[#fff5f6] hover:shadow-lg"
						>
							<div class="mb-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
							<span class="text-center text-lg font-bold text-[#22262d]">Ремонт</span>
						</a>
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
						<div class="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2">
							@for (city of cities; track city) {
								<span class="text-[#22262d]">{{ city }}</span>
								@if (!$last) {
									<span class="text-gray-300" aria-hidden="true">·</span>
								}
							}
						</div>
						<!-- SVG-карта России на всю ширину -->
						<div
							class="mt-6 w-full overflow-hidden rounded-xl border border-gray-200/80 bg-[#fafbfc]"
						>
							<svg
								class="w-full"
								viewBox="0 0 400 200"
								aria-label="Карта России"
								xmlns="http://www.w3.org/2000/svg"
							>
								<path
									fill="#f0f2f5"
									stroke="#22262d"
									stroke-width="0.8"
									stroke-linejoin="round"
									d="M 20 100 L 55 96 L 95 92 L 145 90 L 200 88 L 255 90 L 305 92 L 345 96 L 378 100 L 372 125 L 345 155 L 290 178 L 200 182 L 110 175 L 55 160 L 25 135 Z"
								/>
							</svg>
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
					class="flex flex-col justify-between rounded-2xl border border-[#22262d]/15 bg-[#22262d] p-6 shadow-xl md:p-8"
				>
					<div>
						<h2 class="text-xl font-black text-white md:text-2xl">
							Нужна помощь с подбором?
						</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="mt-5 max-w-sm text-sm leading-relaxed text-gray-300">
							Оставьте запрос или позвоните — подготовим КП с учётом сроков и
							аналогов.
						</p>
					</div>
					<div class="mt-8 flex flex-wrap gap-3">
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
export class MainPageComponent {
	readonly cities = [
		'Москва',
		'Санкт-Петербург',
		'Красноярск',
		'Новосибирск',
		'Екатеринбург',
		'Казань',
		'Краснодар',
		'Ростов-на-Дону',
		'Челябинск',
		'Самара',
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
