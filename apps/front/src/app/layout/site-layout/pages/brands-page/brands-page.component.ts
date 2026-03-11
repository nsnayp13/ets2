import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ImgComponent } from '@ui/components/img/img.component';
import { BrandsService, Brand } from '@app/pages/site/brands/brands.service';
import { SiteNavComponent } from '../../components/site-nav/site-nav.component';

const HERO_BG = 'assets/images/main/warehouse.jpg';

@Component({
	selector: 'app-brands-page',
	standalone: true,
	imports: [CommonModule, ImgComponent, SiteNavComponent],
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


			<!-- Контент: поставщики в белой плашке как на главной -->
			<section class="rounded-2xl border border-gray-200/80 bg-white px-6 py-8 shadow-xl md:px-10 md:py-12">
				<h1 class="text-2xl font-black tracking-tight text-[#22262d] md:text-4xl">Поставщики</h1>
				<div class="mt-3 h-1 w-14 rounded-full bg-[#e30613]"></div>
				<div
					class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6"
				>
					@for (brand of brands; track brand.name) {
						<a
							[href]="brand.link"
							target="_blank"
							rel="noopener"
							class="flex items-center justify-center rounded-xl border border-gray-100 bg-[#fafbfc] p-4 transition hover:border-[#e30613]/30 hover:bg-white"
						>
							<lib-img
								[src]="brand.src"
								height="82px"
								objectFit="contain"
							></lib-img>
						</a>
					}
				</div>
			</section>
		</div>
	`,
})
export class BrandsPageComponent implements OnInit {
	brands: Brand[] = [];
	readonly heroBgImage = HERO_BG;
	private brandsService = inject(BrandsService);

	ngOnInit() {
		this.brandsService.getBrands().subscribe(list => (this.brands = list));
	}
}
