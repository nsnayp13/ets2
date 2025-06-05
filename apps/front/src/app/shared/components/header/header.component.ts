import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	HostListener,
	inject,
	OnInit,
	ViewChild,
} from '@angular/core';
import { AsyncPipe, CurrencyPipe, NgClass, NgForOf, NgIf } from '@angular/common';
import { MenuComponent } from '../menu/menu.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '@ui/components/tag/tag.component';
import { CardComponent } from '@ui/components/card/card.component';
import { TooltipComponent } from '@ui/components/tooltip/tooltip.component';
import { TruncateTextDirective } from '../../directives/truncate-text.directive';
import { FormsModule } from '@angular/forms';
import { SelectComponent } from '@ui/components/select/select.component';
import { SearchInputComponent } from '@ui/components/inputs/search-input/search-input.component';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { SearchHeaderService } from './services/search-header.service';
import { ProductHitHistory, ProductSearch } from '../../../../../../common/back-gql/graphql';
import { BehaviorSubject, Observable } from 'rxjs';
import { SearchInputHistoryComponent } from '@ui/components/inputs/search-input-history/search-input-history.component';
import { ProfileGraphqlService } from '../../graphql/profile/profile.graphql';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { NotificationToastService } from '../../../core/services/notification-toast.service';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { SessionService } from '../../../core/services/session.service';

enum theme {
	light = 'light',
	base = 'base',
	purple = 'purple',
}

class Client {
	accountId: number | undefined;
	email: string | undefined;
	role: string | undefined;
	logged_in?: any;
	logged_in_as?: {
		id: string;
		email: string;
	};
}

interface LoggedIn {
	id: string | undefined;
	email: string | undefined;
}

@Component({
	selector: 'ets-header',
	imports: [
		NgClass,
		MenuComponent,
		IconComponent,
		CaptionComponent,
		SearchInputHistoryComponent,
		LucideAngularModule,
		CurrencyPipe,
		TagComponent,
		CardComponent,
		TooltipComponent,
		TruncateTextDirective,
		FormsModule,
		NgForOf,
		SelectComponent,
		SearchInputComponent,
		NgIf,
		RouterLink,
		SearchInputHistoryComponent,
		AsyncPipe,
	],
	templateUrl: './header.component.html',
	styleUrl: './header.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class HeaderComponent implements OnInit {
	public lastlogedIn$ = new BehaviorSubject<LoggedIn[]>([]);

	private clientStorage: any;

	@ViewChild('popupMenu', { static: false }) popupMenu!: CardComponent;
	@ViewChild('buttonRef', { static: false }) buttonRef: ElementRef | undefined;

	public notificationToastService = inject(NotificationToastService);

	public productSearchResult$!: Observable<ProductSearch[]>;
	public accountSearchResult$!: Observable<any>;
	public productHistorySearchResult$!: Observable<ProductHitHistory[]>;

	// Временно
	email = '';
	managerEmail = '';
	impersonatedEmail = '';
	session = this.sessionService.getSession;
	//  managerEmail = '';
	userEmail = '';

	sessionIdSh = '';
	sessionSh: any;

	isMenuOpen = false; // Управление состоянием бургер-меню
	isScrolled = false;

	store = inject(SearchHeaderService);
	storeProfile = inject(ProfileGraphqlService);
	localStorageSyncService = inject(LocalStorageSyncService);

	userEmail$ = this.localStorageSyncService.userEmail;

	fragmentValue?: string | undefined | null; // Для авторизации под разными аккаунтами

	constructor(
		private localStorage: LocalStorageService,
		private router: Router,
		private route: ActivatedRoute,
		private authSession: AuthSessionService,
		private sessionService: SessionService,
	) {}

	public currentTheme = this.localStorageSyncService.getThemeSignal();

	ngOnInit() {
		console.log('getSession', this.sessionService.getSession());

		this.clientStorage = JSON.parse(localStorage.getItem('client') ?? '{}');

		if (this.clientStorage.logged_in) {
			this.lastlogedIn$.next(this.clientStorage.logged_in);
		}

		this.route.fragment.subscribe(fragment => {
			this.fragmentValue = fragment;
			console.log('Хеш из URL:', fragment);
			// загрузи данные по fragment, если нужно
		});
	}

	loginSh() {
		const user = { email: 'user@example.com', role: 'admin' };
		this.sessionIdSh = this.sessionService.createSessionSh(user);
		console.log('Сессия создана:', this.sessionIdSh);
	}

	loadSh() {
		const data = this.sessionService.getSessionSh(this.sessionIdSh);
		console.log('Загружена сессия:', data);
		this.sessionSh = data;
	}

	toggleMenu() {
		this.isMenuOpen = !this.isMenuOpen;
	}

	@HostListener('window:scroll', [])
	onWindowScroll() {
		this.isScrolled = window.scrollY > 50;
	}

	menuItems = [
		{ label: 'Главная', link: '/' },
		{ label: 'Бренды', link: '/brands' },
		{ label: 'Доставка', link: '/delivery' },
		{ label: 'Контакты', link: '/contacts' },
		{ label: 'Ремонт КПП', link: '/remont' },
		{ label: 'Партнерам', link: '/provider' },
		{ label: 'Админ панель', link: '/admin' },
	];
	// submenu: [] для 2-гс уровня

	price = 10000;
	quantity = 1;
	isPopupOpen = false;

	togglePopup() {
		this.isPopupOpen = !this.isPopupOpen;
	}

	menuItemsPopup = [
		{ url: '/orders', label: 'Мои заказы', icon: 'file-text' },
		{ url: '/cart', label: 'Мои корзины', icon: 'shopping-cart' },
		{ url: '/contacts', label: 'Контакты', icon: 'contact' },
		{ url: '/back', label: 'Возврат', icon: 'search' },
		{ url: '/api', label: 'API', icon: 'file-text' },
		{ url: '/bonus', label: 'Бонусная программа', icon: 'gift' },
		{ url: '/create-cabinet', label: 'Создать клиента', icon: 'file-user' },
		{ url: '/admin', label: 'Админ панель', icon: 'sliders-horizontal' },
		{ url: '/new-amdin-panel', label: 'Новая админка (версия для теста)', icon: 'monitor-cog' },
		{ url: '/sale', label: 'Модель продаж', icon: 'chart-no-axes-combined' },
		{ url: '/woki', label: 'База Знаний', icon: 'book-text' },
		{ url: '/task', label: 'Задачи', icon: 'list-todo' },
	];

	markup = [
		{ value: '0', label: '0' },
		{ value: '10', label: '+ 10%' },
		{ value: '20', label: '20%' },
	];

	clients = [
		{ value: 'active', label: 'Активный' },
		{ value: 'pending', label: 'Ожидание' },
		{ value: 'closed', label: 'Закрыт' },
	];

	onMarkupChange($event: string) {}

	categories = [
		{ id: 1, name: 'Технический Центр ИНФОРКОМ ООО' },
		{ id: 2, name: 'Трак Инжиниринг ООО Екатеринбург' },
		{ id: 3, name: 'ТракГруп ООО (Дебиторщик!)' },
		{ id: 4, name: 'Саратов-Терминал ООО' },
	];

	onCategorySelect(selectedItem: any) {
		console.log('Вы выбрали категорию:', selectedItem);
	}

	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		if (this.buttonRef && this.buttonRef.nativeElement.contains(event.target)) {
			return;
		}

		if (this.popupMenu && this.popupMenu.el && this.popupMenu.el.nativeElement) {
			if (!this.popupMenu.el.nativeElement.contains(event.target)) {
				this.isPopupOpen = false;
			}
		}
	}

	logout(): void {
		// this.localStorage.clear();
		this.localStorage.clearTokens();
		this.localStorageSyncService.removeTheme();
		this.router.navigate(['/auth/sign-in']).then();
	}

	searchProduct($event: any) {
		if ($event) {
			this.productSearchResult$ = this.store.getProductSearch($event);
		}
	}

	searchHistoryProduct() {
		this.productHistorySearchResult$ = this.store.getHistoryProductSearch();
	}

	onValueChanged($event: string) {
		if ($event) {
			this.accountSearchResult$ = this.store.getAccountSearch($event);
		}
	}

	selectClient(item: any) {
		this.storeProfile.getProfile().subscribe(value => {
			const clientStorage = JSON.parse(localStorage.getItem('client') ?? '{}');

			if (value.data.profile.accountId) {
				const client: Client = {
					accountId: value.data.profile.accountId,
					email: value.data.profile.email,
					role: value.data.profile.role,
					logged_in: [
						...(clientStorage.logged_in ?? []).filter(
							(entry: LoggedIn) => entry.id !== item.id,
						),
						{ id: item.id, email: item.email },
					],
					logged_in_as: item
						? {
								id: item.id,
								email: item.email,
							}
						: undefined,
				};

				localStorage.setItem('client', JSON.stringify(client));

				this.authSession.loginAsUser(item.id, item.email);

				this.notificationToastService.addToast(
					`Зашли под пользователем ${item.email}`,
					'ok',
				);

				console.log('item.email нужно послать другой email', item.email);

				this.localStorageSyncService.updateUserEmail(item.email);
				this.localStorageSyncService.userEmail();

				console.log('getUser', this.localStorageSyncService.getUserEmail());

				this.localStorageSyncService.setTheme(theme.purple);
				this.localStorageSyncService.setUserRole(value.data.profile.role);

				this.lastlogedIn$.next(client.logged_in);
			}
		});

		this.isPopupOpen = false;
	}

	onSelectMenuItem($event: MouseEvent) {
		this.isPopupOpen = false;
	}

	logoutSession(): void {
		this.sessionService.logout();
	}

	copy(): void {
		const sid = location.hash.match(/sid=([^&]+)/)?.[1];
		if (sid) {
			navigator.clipboard.writeText(`${location.origin}/contacts#sid=${sid}`);
			alert('Ссылка скопирована!');
		}
	}
}
