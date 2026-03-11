import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteNavComponent } from '../../components/site-nav/site-nav.component';

const HERO_BG = 'assets/images/main/warehouse.jpg';

@Component({
	selector: 'app-delivery-page',
	standalone: true,
	imports: [CommonModule, SiteNavComponent],
	template: `
		<!-- Hero: тот же фон, что на главной -->
		<section
			class="w-screen relative left-1/2 flex min-h-[500px] max-w-none -translate-x-1/2 flex-col items-center justify-center py-8 overflow-hidden"
		>
			<div
				class="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat blur-[0px]"
				[style.background-image]="'url(' + heroBgImage + ')'"
			></div>
			<div class="absolute inset-0 z-1 bg-black/50"></div>
		</section>

		<div class="relative z-10 -mt-[500px] mx-auto max-w-7xl space-y-10 py-10">
			<ets-site-nav></ets-site-nav>

			

			<!-- Контент в белой плашке как на главной -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<h1 class="text-2xl font-black tracking-tight text-[#22262d] md:text-4xl">Доставка</h1>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>

				<div class="mt-8 space-y-8 text-[#3d4451]">
					<section>
						<h2 class="text-xl font-bold text-[#22262d] mt-6 pt-4">Москва и область</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="py-2 leading-relaxed">
							У нас Вы можете заказать доставку приобретаемых запчастей и агрегатов по Москве и
							Московской области. Наш собственный или привлечённый транспорт способен привезти как
							небольшие, так и крупные узлы, такие как КПП, редуктора, мосты и т.д. Стоимость
							доставки зависит от объёма приобретаемой продукции и удалённости мест развозки.
						</p>
						<p class="text-[#e30613] py-2 font-medium">
							Мы сделаем всё, чтобы наша доставка сэкономила Ваше время при ремонте!
						</p>
					</section>

					<section>
						<h2 class="text-xl font-bold text-[#22262d] py-2">Россия</h2>
						<div class="mt-2 h-1 w-10 rounded-full bg-[#e30613]"></div>
						<p class="leading-relaxed mt-2">
							Для удобства получения купленных у нас товаров на всей территории нашей страны, мы
							предлагаем воспользоваться услугами следующих транспортных компаний:
						</p>
						<div class="flex flex-wrap gap-2 py-2">
							<a href="https://www.baikalsr.ru" class="text-[#e30613] hover:text-[#c80511] font-medium" target="_blank" rel="noopener">Байкал</a>
							<a href="https://www.dellin.ru" class="text-[#e30613] hover:text-[#c80511] font-medium" target="_blank" rel="noopener">Деловые линии</a>
							<a href="https://www.ae5000.ru" class="text-[#e30613] hover:text-[#c80511] font-medium" target="_blank" rel="noopener">Автотрейдинг</a>
							<a href="https://www.pecom.ru" class="text-[#e30613] hover:text-[#c80511] font-medium" target="_blank" rel="noopener">ПЭК</a>
						</div>
						<p class="py-2 leading-relaxed">
							Вы так же можете предложить нам отправить Ваш заказ другой транспортной компанией,
							не вошедшей в перечисленные.
						</p>
					</section>

					<section class="pt-2">
						<p class="font-bold text-[#22262d]">
							Самовывоз с нашего склада возможен по адресу: Московская область, г/о Домодедово,
							деревня Шестово, стр 85 к1. Пн-Пт с 9.00 до 19.00, сб с 9:00 до 18:00
						</p>
					</section>
				</div>
			</section>
		</div>
	`,
})
export class DeliveryPageComponent {
	readonly heroBgImage = HERO_BG;
}
