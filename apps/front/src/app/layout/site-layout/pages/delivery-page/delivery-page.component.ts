import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'app-delivery-page',
	standalone: true,
	imports: [CommonModule],
	template: `
		<div class="max-w-4xl mx-auto px-4 py-8">
			<h1 class="text-3xl md:text-4xl font-bold text-gray-900 mb-8">Доставка</h1>

			<div class="space-y-6 text-gray-700">
				<section>
					<h2 class="text-xl font-bold text-gray-900 mt-6 pt-4">Москва и область:</h2>
					<p class="py-2 leading-relaxed">
						У нас Вы можете заказать доставку приобретаемых запчастей и агрегатов по Москве и
						Московской области. Наш собственный или привлечённый транспорт способен привезти как
						небольшие, так и крупные узлы, такие как КПП, редуктора, мосты и т.д. Стоимость
						доставки зависит от объёма приобретаемой продукции и удалённости мест развозки.
					</p>
					<p class="text-red-500 py-2 font-medium">
						Мы сделаем всё, чтобы наша доставка сэкономила Ваше время при ремонте!
					</p>
				</section>

				<section>
					<h2 class="text-xl font-bold text-gray-900 py-2">Россия:</h2>
					<p class="leading-relaxed">
						Для удобства получения купленных у нас товаров на всей территории нашей страны, мы
						предлагаем воспользоваться услугами следующих транспортных компаний:
					</p>
					<div class="flex flex-wrap gap-2 py-2">
						<a href="https://www.baikalsr.ru" class="text-blue-600 hover:underline" target="_blank" rel="noopener">Байкал</a>
						<a href="https://www.dellin.ru" class="text-blue-600 hover:underline" target="_blank" rel="noopener">Деловые линии</a>
						<a href="https://www.ae5000.ru" class="text-blue-600 hover:underline" target="_blank" rel="noopener">Автотрейдинг</a>
						<a href="https://www.pecom.ru" class="text-blue-600 hover:underline" target="_blank" rel="noopener">ПЭК</a>
					</div>
					<p class="py-2 leading-relaxed">
						Вы так же можете предложить нам отправить Ваш заказ другой транспортной компанией,
						не вошедшей в перечисленные.
					</p>
				</section>

				<section class="pt-2">
					<p class="font-bold text-gray-900">
						Самовывоз с нашего склада возможен по адресу: Московская область, г/о Домодедово,
						деревня Шестово, стр 85 к1. Пн-Пт с 9.00 до 19.00, сб с 9:00 до 18:00
					</p>
				</section>
			</div>
		</div>
	`,
})
export class DeliveryPageComponent {}
