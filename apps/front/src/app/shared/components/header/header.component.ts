import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	HostListener,
	inject,
	NgZone,
	OnInit,
	ViewChild,
} from '@angular/core';
import { animate, style, transition, trigger } from '@angular/animations';
import { AsyncPipe, CurrencyPipe, NgClass, NgForOf, NgIf } from '@angular/common';
import { MenuComponent } from '../menu/menu.component';
import { IconComponent } from '@ui/components/icon/icon.component';
import { CaptionComponent } from '@ui/components/typography/caption/caption.component';
import { LucideAngularModule } from 'lucide-angular';
import { TagComponent } from '@ui/components/tag/tag.component';
import { CardComponent } from '@ui/components/card/card.component';
import { TooltipComponent } from '@ui/components/tooltip/tooltip.component';
import { TruncateTextDirective } from '@shared/directives/truncate-text.directive';
import { FormsModule } from '@angular/forms';
import { SelectModule } from 'primeng/select';
import { SearchInputComponent } from '@ui/components/inputs/search-input/search-input.component';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LocalStorageService } from '../../../core/services/local-storage.service';
import { SearchHeaderService } from './services/search-header.service';
import { HeaderFacade } from './services/header.facade';
import {
	AccountDetail,
	ComponentRightModel,
	ProductHitHistory,
	ProductSearch,
} from '@common/back-gql/graphql';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { SearchInputHistoryComponent } from '@ui/components/inputs/search-input-history/search-input-history.component';
import { ProfileGraphqlService } from '../../graphql/profile/profile.graphql';
import { LocalStorageSyncService } from '../../../core/services/local-storage-sync.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { AuthSessionService } from '../../../core/services/auth-session.service';
import { SessionService } from '../../../core/services/session.service';
import { Client, ClientWithId, LoggedIn } from '../../interfaces/client-localstorage';
import { Theme } from '../../enums/theme.enum';
import { map, take } from 'rxjs/operators';
import { AuthenticationService } from '../../../core/services/authentication.service';
import { LoggerService } from '../../../core/services/logger.service';
import { BasketSignalStore } from '../../../shared/signal-store/basket.signal-store';
import { CartPageFacade } from '../../../pages/site/cart-page/cart-page.facade';
import { OffersStore } from '../../signal-store/offers.signal-store';
import { PrimarySessionFacade } from '../../../core/facades/primary-session.facade';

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
		SelectModule,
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
	animations: [
		trigger('fadeSlide', [
			transition(':enter', [
				style({ opacity: 0, transform: 'translateY(-8px)' }),
				animate('180ms ease-out', style({ opacity: 1, transform: 'translateY(0)' })),
			]),
			transition(':leave', [
				style({ opacity: 1, transform: 'translateY(0)' }),
				animate('140ms ease-in', style({ opacity: 0, transform: 'translateY(-8px)' })),
			]),
		]),
	],
})
export class HeaderComponent implements OnInit {
	public lastlogedIn$ = new BehaviorSubject<LoggedIn[]>([]);

	private clientStorage: Client | null = null;

	@ViewChild('popupMenu', { static: false }) popupMenu!: CardComponent;
	@ViewChild('buttonRef', { static: false }) buttonRef: ElementRef | undefined;
	@ViewChild('profileMobileButton', { static: false }) profileMobileButton:
		| ElementRef
		| undefined;

	public notificationToastService = inject(NotificationToastService);

	public productSearchResult$: Observable<ProductSearch[]> = of([]);
	public accountSearchResult$: Observable<
		{ id: number | string; email: string; clientName: string | undefined }[]
	> = of([]);
	public productHistorySearchResult$: Observable<ProductHitHistory[]> = of([]);
	protected readonly Number = Number;

	// Временно
	email = '';
	session = this.sessionService.getSession;

	isMenuOpen = false; // Управление состоянием бургер-меню
	isScrolled = false;

	store = inject(SearchHeaderService);
	storeProfile = inject(ProfileGraphqlService);
	localStorageSyncService = inject(LocalStorageSyncService);
	basketSignalStore = inject(BasketSignalStore);
	cartPageFacade = inject(CartPageFacade);
	offersStore = inject(OffersStore);
	headerFacade = inject(HeaderFacade);
	authSessionService = inject(AuthSessionService);
	primarySessionFacade = inject(PrimarySessionFacade);

	get price() {
		return this.basketSignalStore.sum();
	}

	get totalCartQuantity() {
		// Используем количество товаров из корзины (offers.length)
		return this.cartPageFacade.offers().length;
	}

	userEmail$ = this.localStorageSyncService.userEmail;

	fragmentValue?: string | undefined | null; // Для авторизации под разными аккаунтами

	public selectedAccountDetail: AccountDetail | null = null;

	constructor(
		private localStorage: LocalStorageService,
		private router: Router,
		private route: ActivatedRoute,
		private authSession: AuthSessionService,
		private sessionService: SessionService,
		private authService: AuthenticationService,
		private zone: NgZone,
		private logger: LoggerService,
	) {
		// Создаем эффект для отслеживания смены пользователя в сессии
		// effect(() => {
		// 	const session = this.sessionService.getSession(); // не используеться
		// 	// Этот эффект будет срабатывать при любом изменении сессии
		// 	// Логика обработки будет в методе setSessionHashAndNotify
		// });
	}

	public currentTheme = this.localStorageSyncService.getThemeSignal();

	ngOnInit() {
		this.clientStorage = this.localStorage.getItem('client');

		if (this.clientStorage?.logged_in) {
			this.lastlogedIn$.next(this.clientStorage.logged_in);
		}

		this.route.fragment.subscribe(fragment => {
			this.fragmentValue = fragment;
		});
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
	// submenu: [] для 2-го уровня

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
		{ url: '/loyalty', label: 'Бонусная программа', icon: 'gift' },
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
	selectedMarkup: { value: string; label: string } | null = null;

	clients = [
		{ value: 'active', label: 'Активный' },
		{ value: 'pending', label: 'Ожидание' },
		{ value: 'closed', label: 'Закрыт' },
	];

	onMarkupChange(_event: string): void {
		// TODO: Implement markup change handling if needed
	}

	categories = [
		{ id: 1, name: 'Технический Центр ИНФОРКОМ ООО' },
		{ id: 2, name: 'Трак Инжиниринг ООО Екатеринбург' },
		{ id: 3, name: 'ТракГруп ООО (Дебиторщик!)' },
		{ id: 4, name: 'Саратов-Терминал ООО' },
	];

	@HostListener('document:click', ['$event'])
	onClickOutside(event: Event) {
		// Проверяем клик по десктопной или мобильной кнопке
		const isClickOnDesktopButton =
			this.buttonRef && this.buttonRef.nativeElement.contains(event.target);
		const isClickOnMobileButton =
			this.profileMobileButton &&
			this.profileMobileButton.nativeElement.contains(event.target);

		if (isClickOnDesktopButton || isClickOnMobileButton) {
			return;
		}

		// Если клик не по кнопкам и не по popup, закрываем popup
		if (this.popupMenu && this.popupMenu.el && this.popupMenu.el.nativeElement) {
			if (!this.popupMenu.el.nativeElement.contains(event.target)) {
				this.isPopupOpen = false;
			}
		}
	}

	logout(): void {
		try {
			// Последовательно очищаем все данные
			this.localStorageSyncService.removeTheme();
			this.localStorage.clearAuthData();
			this.localStorage.removeItem('client');
			this.localStorage.removeItem('userRole');
			this.localStorage.removeItem('basketSum');
			// basketActiveId не должен храниться глобально в localStorage

			// Вызываем logout у сервисов
			this.sessionService.logout();
			this.authService.logout();

			this.authSessionService.clearAllSessions();

			// Устанавливаем базовую тему
			this.localStorageSyncService.setTheme(Theme.base);

			// Выполняем навигацию. Так как это (click) событие,
			// мы уже находимся в зоне Angular, но `zone.run` не повредит.
			this.zone.run(() => {
				this.router.navigate(['/auth/sign-in']).catch(err => {
					// Логируем ошибку, если навигация не удалась
					this.logger.error('Navigation failed during logout', err);
				});
			});

			this.authService
				.logoutCookies()
				.pipe(take(1))
				.subscribe({
					next: () => {
						this.logger.info('Logout cookies request succeeded');
					},
					error: err => this.logger.error('Logout cookies request failed', err),
				});
		} catch (err) {
			this.logger.error('An error occurred during logout', err);
			// В случае любой ошибки, все равно пытаемся перенаправить пользователя
			this.router.navigate(['/auth/sign-in']);
		}
	}

	searchProduct($event: unknown): void {
		if ($event && typeof $event === 'string') {
			this.productSearchResult$ = this.store.getProductSearch($event);
		}
	}

	searchHistoryProduct() {
		this.productHistorySearchResult$ = this.store.getHistoryProductSearch();
	}

	onValueChanged($event: string): void {
		if ($event) {
			this.accountSearchResult$ = this.store.getAccountSearch($event).pipe(
				map(accounts => {
					return accounts.map(account => ({
						id: account.id,
						email: account.email,
						clientName: account.clientName ?? '',
					}));
				}),
			);
		}
	}

	private convertToClientWithId(
		item:
			| LoggedIn
			| {
					id: string | number;
					email: string;
					name?: string;
					clientName?: string;
			  },
	): ClientWithId {
		return {
			id: String(item.id),
			email: item.email,
			name: item.name,
			clientName: item.clientName,
			accountId: undefined,
			role: undefined,
		};
	}

	selectClient(
		item: LoggedIn | { id: string | number; email: string; name?: string; clientname?: string },
	) {
		const clientWithId = this.convertToClientWithId(item);

		this.storeProfile.getProfile().subscribe(value => {
			const clientStorage: Client | null = this.localStorage.getItem('client');

			const loggedIn = clientStorage?.logged_in ?? [];

			if (value.data.profile.accountId) {
				const client: Client = {
					accountId: value.data.profile.accountId,
					componentRights: value.data.profile.componentRights,
					email: value.data.profile.email,
					role: value.data.profile.role,
					logged_in: [
						...(loggedIn ?? []).filter(
							(entry: LoggedIn) => entry.id !== clientWithId.id,
						),
						{
							id: clientWithId.id,
							email: clientWithId.email,
							name: clientWithId.name,
							clientName: clientWithId.clientName,
						},
					],
					logged_in_as: {
						id: clientWithId.id,
						email: clientWithId.email,
					},
				};

				this.localStorage.setItem('client', client);

				// Возникает ошибка на сервере с получение продукта
				this.authSession.loginAsUser(
					clientWithId.id,
					clientWithId.email,
					clientWithId.name,
				);

				this.localStorageSyncService.updateUserEmail(clientWithId.email);
				this.localStorageSyncService.userEmail();

				this.localStorageSyncService.setTheme(Theme.purple);
				this.localStorageSyncService.setUserRole(value.data.profile.role);

				this.lastlogedIn$.next(client.logged_in ?? []);
			}
		});

		// Получение данных для клиента из AccountDetail
		// Поправить ошибку на сервере
		// Сделать через сигнал + store и обновить данные
		this.storeProfile.getAccountDetailByUserId(clientWithId.id).subscribe(detail => {
			if (detail) {
				this.selectedAccountDetail = detail;
			} else {
				this.selectedAccountDetail = null;
			}
		});

		// Ждем обновления контекста пользователя, затем выполняем поиск
		const checkUserContext = () => {
			const session = this.sessionService.getSession();
			if (session?.user?.email === clientWithId.email) {
				// Контекст обновился - выполняем поиск
				this.offersStore.onAccountChange();
				this.headerFacade.searchFromUrl();
			} else {
				// Контекст еще не обновился - проверяем через 50ms
				setTimeout(checkUserContext, 50);
			}
		};

		// Запускаем проверку с небольшой задержкой
		setTimeout(checkUserContext, 100);

		this.isPopupOpen = false;
	}

	onSelectMenuItem(_event: MouseEvent) {
		this.isPopupOpen = false;
	}

	logoutSession(email: string): void {
		try {
			const client = this.localStorage.getItem('client') as Client | null;
			if (!client) {
				throw new Error('Данные клиента не найдены в localStorage.');
			}

			// Если мы пытаемся выйти из основной сессии, делаем полный logout
			if (email === client.email) {
				this.logout();
				return;
			}

			// Находим и удаляем гостевую сессию из localStorage
			const sid = this.getSidByEmail(email);
			if (sid) {
				// localStorage.removeItem(`session_${sid}`);
			} else {
				this.logger.warn(`Не удалось найти сессию для email: ${email}`);
			}

			// Восстанавливаем email основного пользователя в UI и сбрасываем тему
			this.localStorageSyncService.syncUserEmailFromStorage();
			const user = this.localStorage.getItem('user') as { id: string; email: string } | null;
			if (!user) {
				this.logger.error('Основной пользователь не найден в localStorage');
				this.notificationToastService.addToast(
					'Основной пользователь не найден в localStorage',
					'error',
				);
			}
			this.localStorageSyncService.setTheme(Theme.base);

			// Убираем признак гостевого входа из объекта client
			delete client.logged_in_as;
			this.localStorage.setItem('client', client);

			// Вызываем logout у сервиса, чтобы он почистил свое внутреннее состояние
			this.sessionService.logout();

			// Убираем хэш из URL
			this.zone.run(() => {
				this.router.navigate([], {
					fragment: undefined,
					replaceUrl: true,
					queryParamsHandling: 'preserve',
				});
			});

			// После уничтожения гостевой сессии восстанавливаем primary-сессию и контекст корзины
			// this.primarySessionFacade.restorePrimarySessionIfExists();
			this.primarySessionFacade.restorePrimarySessionSilently();

			this.notificationToastService.addToast(
				`Сессия с пользователем ${email} завершена`,
				'ok',
			);
		} catch (error) {
			this.logger.error('Ошибка во время выхода из гостевой сессии', error);
			this.notificationToastService.addToast(
				'Произошла ошибка при выходе из сессии',
				'error',
			);

			this.logger.error('Неизвестная ошибка', error);
		}
	}

	get isLoggedIn(): boolean {
		return this.sessionService.isLoggedIn();
	}

	get currentUserId(): string | number | null {
		return this.sessionService.getUser()?.id ?? null;
	}

	get componentRights(): ComponentRightModel[] | null {
		const client = this.localStorage.getItem('client') as Client | null;
		return client?.componentRights ?? null;
	}

	getSidByEmail(email: string): string | null {
		for (let i = 0; i < localStorage.length; i++) {
			const key = localStorage.key(i);
			if (key && key.startsWith('session_')) {
				const raw = localStorage.getItem(key);
				if (!raw) continue;
				try {
					const session = JSON.parse(raw);
					if (session.user?.email === email) {
						return key.replace('session_', '');
					}
				} catch {
					this.logger.error('Некорректная строка');
				}
			}
		}
		return null;
	}

	gotoSession(email: string): void {
		this.notificationToastService.addToast(
			`Сессия с пользователем ${email} восстановлена`,
			'ok',
		);
	}

	// Возвращает sid из hash части URL (если он есть). Используется для проверки, какая сессия сейчас активна
	private getSidFromHash(): string | null {
		const m = window.location.hash.match(/sid=([^&]+)/);
		return m?.[1] ?? null;
	}

	// Проверяет, активна ли уже текущая сессия для переданного пользователя (сравнение по email и sid)
	isCurrentSession(sid: string, email: string): boolean {
		const current = this.sessionService.getUser();
		const sameUser = current?.email === email;
		const sameSid = this.getSidFromHash() === sid;
		return !!sameUser && sameSid;
	}

	// Хелпер: сравнение переданного sid с тем, что находится в hash URL
	private isSameSidInHash(targetSid: string): boolean {
		const m = window.location.hash.match(/sid=([^&]+)/);
		return m?.[1] === targetSid;
	}

	// Хелпер: проверка, совпадает ли email текущего пользователя с заданным email
	private isSameUser(email: string): boolean {
		const current = this.sessionService.getUser();
		return current?.email === email;
	}

	// Восстановление сессии
	public setSessionHashAndNotify(sid: string, email: string, event: Event) {
		event.preventDefault();
		event.stopPropagation();

		// Возникает ошибка на сервере с получение продукта
		window.location.hash = `sid=${sid}`;

		if (this.isSameUser(email) && this.isSameSidInHash(sid)) {
			this.notificationToastService.addToast('Сессия уже активна', 'warning');
			return;
		}

		this.localStorageSyncService.setTheme(Theme.purple);

		// Используем setTimeout для проверки смены пользователя
		const checkUserChange = () => {
			const session = this.sessionService.getSession();
			if (session?.user?.email === email) {
				const basketId = Number(
					this.sessionService.getSession()?.basketActiveId ??
						this.localStorageSyncService.basketActiveId(),
				);
				this.cartPageFacade.loadOffersByBasketId(Number.isNaN(basketId) ? null : basketId);
				this.headerFacade.searchFromUrl();
			} else {
				// Если пользователь еще не сменился, проверяем через 100ms
				setTimeout(checkUserChange, 100);
			}
		};

		// Запускаем проверку с небольшой задержкой
		setTimeout(checkUserChange, 100);

		this.gotoSession(email);
	}

	/**
	 * Обработчик события productOfferSelected из search-input-history компонента
	 */
	public onProductOfferSelected(data: {
		productId: number;
		hitId: number;
		basketId?: number;
	}): void {
		// Используем offers store для загрузки данных
		this.offersStore.loadByIds(
			String(data.productId),
			String(data.hitId),
			data.basketId ? String(data.basketId) : undefined,
		);

		// Также сохраняем в localStorage для совместимости
		// this.saveProductOfferData(data.productId, data.hitId, data.basketId);
	}
}
