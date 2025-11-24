import {
	ChangeDetectionStrategy,
	Component,
	Input,
	OnDestroy,
	OnInit,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { TabsComponent } from '@ui/components/tabs/tabs.component';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { SwiperOptions } from 'swiper/types';
import { LucideAngularModule } from 'lucide-angular';
import { ButtonComponent } from '@ui/components/buttons/button/button.component';
import { SwiperComponent } from '@ui/components/sliders/swiper/swiper.component';
import { CardComponent } from '@ui/components/card/card.component';
import { ImgComponent } from '@ui/components/img/img.component';
import { GlobalService } from '@common/global-service';
import { DepartmentOutput, UserOutput } from '@common/back-gql/graphql';
import { Apollo } from 'apollo-angular';
import { GET_USERS } from '../../graphql/users/users.query';

interface CarouselOptions {
	items: number;
	loop: boolean;
	margin: number;
	nav: boolean;
	dots: boolean;
	autoplay: boolean;
	autoplayTimeout: number;
	responsiveRefreshRate: number;
	smartSpeed: number;
	animateOut: string;
	animateIn: string;
	responsive: {
		[key: string]: {
			items: number;
			autoWidth: boolean;
		};
	};
}

@Component({
	selector: 'ets-contacts-tabs',
	imports: [
		CommonModule,
		TabsComponent,
		LucideAngularModule,
		ButtonComponent,
		SwiperComponent,
		CardComponent,
		ImgComponent,
	],
	templateUrl: './contacts-tabs.component.html',
	styleUrl: './contacts-tabs.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactsTabsComponent implements OnInit, OnDestroy {
	@Input() data: DepartmentOutput[] | undefined;
	public carouselOptionsBrands: CarouselOptions = {
		items: 8,
		loop: true,
		margin: 12,
		nav: false,
		dots: false,
		autoplay: true,
		autoplayTimeout: 3000,
		responsiveRefreshRate: 200,
		smartSpeed: 1000,
		animateOut: 'fadeOut',
		animateIn: 'fadeIn',
		responsive: {
			'0': { items: 1, autoWidth: false },
			'360': { items: 1, autoWidth: false },
			'400': { items: 2, autoWidth: false },
			'600': { items: 3, autoWidth: false },
		},
	};
	public globalService = inject(GlobalService);
	public userUrlImg: string = this.globalService.userImg;

	private usersByDepartment: Record<number, UserOutput[]> = {};
	private sanitizer = inject(DomSanitizer);
	private apollo = inject(Apollo);

	constructor() {
		this.checkScreenSize();
	}

	sanitizeUrl(url: string): SafeResourceUrl {
		return this.sanitizer.bypassSecurityTrustResourceUrl(url);
	}

	isDesktop = true;
	isContactVisible = true;

	ngOnInit() {
		// Работа с window только на клиенте
		if (typeof window !== 'undefined') {
			window.addEventListener('resize', this.checkScreenSize.bind(this));
			this.carouselOptions();
		}

		// Загрузим список пользователей и сгруппируем по departmentId
		// Этот запрос должен работать и на SSR, и на клиенте
		this.apollo
			.query<{ users: Array<UserOutput> }>({
				query: GET_USERS,
				variables: { filter: { showInContacts: true } },
				fetchPolicy: 'cache-first', // Используем cache-first для SSR - данные будут из кэша на клиенте
			})
			.subscribe(({ data }) => {
				const next: typeof this.usersByDepartment = {};
				for (const u of data?.users ?? []) {
					const deptId: number | null =
						(u?.departmentId as number | null) ??
						(u?.department?.id != null ? Number(u.department.id) : null);
					if (deptId == null) continue;
					if (u?.showInListManager === false) continue;
					next[deptId] = next[deptId] || [];
					next[deptId].push(u);
				}
				this.usersByDepartment = next;
			});
	}

	ngOnDestroy() {
		if (typeof window !== 'undefined') {
			window.removeEventListener('resize', this.checkScreenSize.bind(this));
		}
	}

	checkScreenSize() {
		if (typeof window !== 'undefined') {
			this.isDesktop = window.innerWidth > 768;
		}
	}

	toggleContactVisibility() {
		this.isContactVisible = !this.isContactVisible;
	}

	carouselOptions() {
		return (this.carouselOptionsBrands = {
			items: 8,
			loop: true,
			margin: 12,
			nav: false,
			dots: false,
			autoplay: true,
			autoplayTimeout: 3000,
			responsiveRefreshRate: 200,
			smartSpeed: 1000,
			animateOut: 'fadeOut',
			animateIn: 'fadeIn',
			responsive: {
				0: { items: 1, autoWidth: false },
				360: { items: 1, autoWidth: false },
				400: { items: 2, autoWidth: false },
				600: { items: 3, autoWidth: false },
			},
		});
	}

	swiperOptionsBrands: SwiperOptions = {
		slidesPerView: 1,
		spaceBetween: 10,
		pagination: {
			clickable: true,
		},
		breakpoints: {
			'@0.00': {
				slidesPerView: 1,
				spaceBetween: 10,
			},
			'@0.75': {
				slidesPerView: 2,
				spaceBetween: 20,
			},
			'@1.00': {
				slidesPerView: 3,
				spaceBetween: 40,
			},
			'@1.50': {
				slidesPerView: 4,
				spaceBetween: 50,
			},
		},
	};

	get tabsData() {
		const items =
			this.data?.map(partner => ({
				...partner,
				title: partner.title || partner.shortName || 'Без названия',
				users: this.usersByDepartment[partner.id] || [],
			})) || [];
		return items.sort((a, b) =>
			String(a.title ?? '')
				.trim()
				.toLocaleLowerCase('ru-RU')
				.localeCompare(
					String(b.title ?? '')
						.trim()
						.toLocaleLowerCase('ru-RU'),
				),
		);
	}
}
