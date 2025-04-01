import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';
import { TextComponent } from '@ui/components/typography/text/text.component';
import { HeadlineComponent } from '@ui/components/typography/headline/headline.component';
import { VListComponent } from '@ui/components/v-list/v-list.component';
import { HrComponent } from '@ui/components/hr/hr.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { SliderComponent } from '@ui/components/sliders/slider/slider.component';

@Component({
	selector: 'ets-remont',
	imports: [
		CommonModule,
		ImgComponent,
		TextComponent,
		HeadlineComponent,
		VListComponent,
		HrComponent,
		CaptionComponent,
		SliderComponent,
	],
	templateUrl: './remont.component.html',
	styleUrl: './remont.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemontComponent {
	items = [
		{
			name:
				'Сертифицированные мастера с опытом работы более 11 лет и\n' +
				'подтвержденной квалификацией',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name:
				'(При условии быстрого согласования со стороны клиента в порядке\n' +
				'            разбор/ дефектовка / утверждение /сборка',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name: 'Делаем фото и видео фиксацию неисправности агрегата',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name:
				'Бесплатная доставка снятого агрегата от клиента до нашего сервиса и\n' +
				'          обратно',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name:
				'В наличии самый широкий ассортимент запасных частей для грузовой\n' +
				'          трансмиссии в России',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name:
				'Осуществляем доставку транспортной компанией снятых агрегатов из\n' +
				'          других регионов',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name: 'Гарантия на работы и запчасти 6 месяцев',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
		{
			name: 'Полный комлект закрывающих документов!',
			imgSrc: 'https://siteapi.etsgroup.ru/media/images/site/remont/294868.png',
		},
	];
}
