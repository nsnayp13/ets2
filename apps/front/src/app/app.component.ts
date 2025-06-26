import { Component, signal } from '@angular/core';
import {
	NavigationCancel,
	NavigationEnd,
	NavigationError,
	RouteConfigLoadEnd,
	RouteConfigLoadStart,
	Router,
	RouterModule,
} from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';
import { SessionService } from './core/services/session.service';
import { HashRoutingService } from './core/services/hash-routing-service.service';
import { PreloadComponent } from './shared/components/preload/preload.component';
import { NgIf } from '@angular/common';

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
	styleUrl: './app.component.scss',
})
export class AppComponent {
	title = 'front';

	loading = signal(false);

	constructor(
		private router: Router,
		session: SessionService,
		// eslint-disable-next-line unused-imports/no-unused-vars
		hashRoutingService: HashRoutingService, // чтобы работал hash
	) {
		this.router.events.subscribe(event => {
			if (event instanceof RouteConfigLoadStart) {
				this.loading.set(true);
			} else if (
				event instanceof RouteConfigLoadEnd ||
				event instanceof NavigationEnd ||
				event instanceof NavigationError ||
				event instanceof NavigationCancel
			) {
				this.loading.set(false);
			}
		});

		if (typeof window !== 'undefined') {
			session.loadSessionFromHash();
			window.addEventListener('hashchange', () => session.loadSessionFromHash());
		}
	}
}
