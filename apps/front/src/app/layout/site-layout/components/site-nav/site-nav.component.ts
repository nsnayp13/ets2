import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
	selector: 'ets-site-nav',
	standalone: true,
	imports: [RouterLink, RouterLinkActive],
	styles: [
		`
			:host {
				display: flex;
				width: 100%;
				justify-content: center;
			}
		`,
	],
	template: `
		<nav class="flex flex-wrap items-center justify-center gap-10 px-4">
			<a routerLink="/layout/main" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" [routerLinkActiveOptions]="{ exact: true }" class="font-bold text-white transition hover:text-white/90">Главная</a>
			<a routerLink="/layout/brands" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Бренды</a>
			<a routerLink="/layout/delivery" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Доставка</a>
			<a routerLink="/layout/contacts" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Контакты</a>
			<a routerLink="/layout/remont" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Ремонт КПП</a>
			<a routerLink="/layout/partners" routerLinkActive="border-b-2 border-[#e30613] pb-0.5" class="font-bold text-white transition hover:text-white/90">Партнерам</a>
		</nav>
	`,
})
export class SiteNavComponent {}
