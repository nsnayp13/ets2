import { Component, signal, PLATFORM_ID, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';
import { SessionService } from './core/services/session.service';
import { HashRoutingService } from './core/services/hash-routing-service.service';
import { PreloadComponent } from './shared/components/preload/preload.component';
import { NgIf } from '@angular/common';
import { PrimarySessionFacade } from './core/facades/primary-session.facade';
import { AuthenticationService } from './core/services/authentication.service';

@Component({
	standalone: true,
	imports: [
		RouterModule,
		NotificationToastComponent,
		SearchPopupComponent,
		PreloadComponent,
		NgIf,
	],
	selector: 'ets-root',
	templateUrl: './app.component.html',
	styleUrl: './app.component.css',
})
export class AppComponent {
	title = 'front';

	loading = signal(false);
	private isHydrating = true;

	private router = inject(Router);
	private session = inject(SessionService);
	private hashRoutingService = inject(HashRoutingService);
	private primarySessionFacade = inject(PrimarySessionFacade);
	private authService = inject(AuthenticationService);
	private platformId = inject(PLATFORM_ID);

	constructor() {
		// После первой навигации считаем гидратацию завершенной
		// this.router.events.subscribe(event => {
		// 	if (event instanceof NavigationEnd && this.isHydrating) {
		// 		// Первая навигация после SSR - гидратация завершена
		// 		setTimeout(() => {
		// 			this.isHydrating = false;
		// 		}, 100);
		// 	}

		// 	if (event instanceof RouteConfigLoadStart) {
		// 		// Игнорируем события lazy loading во время гидратации
		// 		if (!this.isHydrating && isPlatformBrowser(this.platformId)) {
		// 			this.loading.set(true);
		// 		}
		// 	} else if (
		// 		event instanceof RouteConfigLoadEnd ||
		// 		event instanceof NavigationEnd ||
		// 		event instanceof NavigationError ||
		// 		event instanceof NavigationCancel
		// 	) {
		// 		this.loading.set(false);
		// 	}
		// });

		if (typeof window !== 'undefined') {
			this.session.loadSessionFromHash();
			window.addEventListener('hashchange', () => {
				this.session.loadSessionFromHash();
			});

			// Восстанавливаем авторизацию если есть ключи (accessToken)
			// restoreAuth() всегда вызывает getProfile если есть токен
			// и восстанавливает accountDetail из localStorage если есть sid
			this.authService.restoreAuth().then(() => {
				// НЕ восстанавливаем sid для /admin роутов
				if (window.location.pathname.startsWith('/admin')) {
					// Убираем sid из URL если он есть при переходе на /admin
					if (window.location.hash.includes('sid=')) {
						const newHash = window.location.hash
							.replace(/sid=[^&]+&?/, '')
							.replace(/^#&/, '#')
							.replace(/^#$/, '');
						window.location.hash = newHash;
					}
					return;
				}

				// Восстанавливаем primary-session ТОЛЬКО если sid уже есть в URL
				// Если sid нет - не восстанавливаем автоматически (только при явном выборе клиента)
				if (window.location.hash.includes('sid=')) {
					// Если sid есть в URL - восстанавливаем сессию тихо (без изменения URL)
					this.primarySessionFacade.restorePrimarySessionSilently();
				}
				// Если sid нет - ничего не делаем, пользователь работает под основной сессией
			});
		}
	}
}
