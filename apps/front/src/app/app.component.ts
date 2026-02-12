import { Component, signal, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';
import { PreloadComponent } from './shared/components/preload/preload.component';
import { NgIf } from '@angular/common';
import { AuthenticationService } from './core/services/authentication.service';
import { BootstrapService } from './core/services/bootstrap.service';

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

	private authService = inject(AuthenticationService);
	private bootstrapService = inject(BootstrapService);

	constructor() {
		if (typeof window !== 'undefined') {
			// Единая точка входа: проверка токена → bootstrap (profile → account → baskets → ready)
			this.authService.restoreAuth().then(async () => {
				const accessToken = this.authService.getAccessToken();
				if (!accessToken) {
					// Нет токена — не авторизован, bootstrap не нужен
					return;
				}

				// НЕ восстанавливаем sid для /admin роутов
				if (window.location.pathname.startsWith('/admin')) {
					if (window.location.hash.includes('sid=')) {
						const newHash = window.location.hash
							.replace(/sid=[^&]+&?/, '')
							.replace(/^#&/, '#')
							.replace(/^#$/, '');
						window.location.hash = newHash;
					}
				}

				// Полная инициализация: profile → account → baskets → ready
				const profile = await this.bootstrapService.bootstrap();
				if (profile) {
					this.authService.markAuthRestored({
						id: profile.accountId,
						email: profile.email,
						role: profile.role as unknown,
					});
				} else {
					this.authService.markAuthRestored();
				}
			});

			// hashchange — менеджер переключил вкладку/сессию
			window.addEventListener('hashchange', () => {
				this.bootstrapService.onHashChange();
			});
		}
	}
}
