import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SiteNavComponent } from '../../components/site-nav/site-nav.component';

const HERO_BG = 'assets/images/main/warehouse.jpg';

@Component({
	selector: 'app-partners-page',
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

			<!-- Контент в белой плашке -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<h1 class="text-2xl font-black tracking-tight text-[#22262d] md:text-4xl">Партнерам</h1>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>

				<p class="mt-8 text-lg font-semibold leading-relaxed text-[#22262d]">
					Если у вас есть предложения о сотрудничестве, вы можете направить письмо в соответствующий отдел:
				</p>

				<div class="mt-10 space-y-4">
					<div class="flex flex-col gap-1 border-b border-gray-100 py-4 md:flex-row md:items-start md:gap-4">
						<a href="mailto:import@etsgroup.ru" class="font-semibold text-[#e30613] hover:text-[#c80511] hover:underline shrink-0">import&#64;etsgroup.ru</a>
						<span class="text-[#3d4451]">Международная логистика и таможенное оформление</span>
					</div>
					<div class="flex flex-col gap-1 border-b border-gray-100 py-4 md:flex-row md:items-start md:gap-4">
						<a href="mailto:zakup@etsgroup.ru" class="font-semibold text-[#e30613] hover:text-[#c80511] hover:underline shrink-0">zakup&#64;etsgroup.ru</a>
						<span class="text-[#3d4451]">Закупки автозапчастей</span>
					</div>
					<div class="flex flex-col gap-1 border-b border-gray-100 py-4 md:flex-row md:items-start md:gap-4">
						<a href="mailto:dostavka@etsgroup.ru" class="font-semibold text-[#e30613] hover:text-[#c80511] hover:underline shrink-0">dostavka&#64;etsgroup.ru</a>
						<span class="text-[#3d4451]">Доставка груза по РФ</span>
					</div>
					<div class="flex flex-col gap-1 border-b border-gray-100 py-4 md:flex-row md:items-start md:gap-4">
						<a href="mailto:marketing@etsgroup.ru" class="font-semibold text-[#e30613] hover:text-[#c80511] hover:underline shrink-0">marketing&#64;etsgroup.ru</a>
						<span class="text-[#3d4451]">Маркетинг</span>
					</div>
					<div class="flex flex-col gap-1 py-4 md:flex-row md:items-start md:gap-4">
						<a href="mailto:hr@etsgroup.ru" class="font-semibold text-[#e30613] hover:text-[#c80511] hover:underline shrink-0">hr&#64;etsgroup.ru</a>
						<span class="text-[#3d4451]">Подбор персонала</span>
					</div>
				</div>
			</section>
		</div>
	`,
})
export class PartnersPageComponent {
	readonly heroBgImage = HERO_BG;
}
