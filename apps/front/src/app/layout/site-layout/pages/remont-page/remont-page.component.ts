import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';

@Component({
	selector: 'app-remont-page',
	standalone: true,
	imports: [CommonModule, ImgComponent],
	template: `
		<div class="max-w-6xl mx-auto px-4 py-8">
			<h1 class="text-3xl md:text-4xl font-bold text-gray-900 mb-8">Ремонт</h1>

			<div class="w-full mt-4 mb-8">
				<lib-img
					src="https://siteapi.etsgroup.ru/media/images/site/remont/Банер_верхний.jpg"
					height="250px"
				></lib-img>
			</div>

			<div class="text-gray-800 font-bold text-lg leading-7 tracking-wide mt-8">
				<p>
					Наша компания больше 11 лет успешно занимается поставкой запасных частей и
					осуществляет комплексный ремонт агрегатной продукции европейского производства:
					MAN, VOLVO TRUCKS, IVECO, MERCEDES-BENZ, DAF, SCANIA, FORD TRUCKS, RENAULT и др.
				</p>
			</div>

			<h2 class="text-2xl font-bold text-red-600 mt-12 mb-4">Плюсы работы с нами:</h2>
			<ul class="space-y-4">
				@for (item of items; track item.name) {
					<li class="flex items-start gap-4 p-4 bg-gray-50 rounded-lg">
						<lib-img [src]="item.imgSrc" height="60px" width="60px" objectFit="contain"></lib-img>
						<span class="text-gray-700">{{ item.name }}</span>
					</li>
				}
			</ul>

			<h2 class="text-2xl font-bold text-red-600 mt-12 mb-4 text-center">
				Фотографии и видео наших работ
			</h2>
			<div class="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
				<lib-img
					[isEtsImgBox]="true"
					src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 1.jpg"
					class="w-full cursor-pointer rounded-lg overflow-hidden"
				></lib-img>
				<lib-img
					[isEtsImgBox]="true"
					src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 2.jpg"
					class="w-full cursor-pointer rounded-lg overflow-hidden"
				></lib-img>
				<lib-img
					[isEtsImgBox]="true"
					src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 3.jpg"
					class="w-full cursor-pointer rounded-lg overflow-hidden"
				></lib-img>
				<lib-img
					[isEtsImgBox]="true"
					src="https://siteapi.etsgroup.ru/media/images/site/remont/Фото 4.jpg"
					class="w-full cursor-pointer rounded-lg overflow-hidden"
				></lib-img>
			</div>

			<h2 class="text-2xl font-bold text-red-600 mt-12 mb-4">Наши сервисы:</h2>
			<p class="text-red-600 font-bold text-lg mt-4">+7 (966) 172 66 78</p>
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
