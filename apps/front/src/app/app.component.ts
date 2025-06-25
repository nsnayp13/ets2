import { Component, signal } from '@angular/core';
import { RouteConfigLoadEnd, RouteConfigLoadStart, Router, RouterModule } from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';
import { SessionService } from './core/services/session.service';
import { HashRoutingService } from './core/services/hash-routing-service.service';

@Component({
	standalone: true,
	imports: [RouterModule, NotificationToastComponent, SearchPopupComponent],
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'app-root',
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
			} else if (event instanceof RouteConfigLoadEnd) {
				this.loading.set(false);
			}
		});

		if (typeof window !== 'undefined') {
			session.loadSessionFromHash();
			window.addEventListener('hashchange', () => session.loadSessionFromHash());
		}
	}
}
