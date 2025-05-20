import { Component, signal } from '@angular/core';
import { RouteConfigLoadEnd, RouteConfigLoadStart, Router, RouterModule } from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';
import { PreloadComponent } from './shared/components/preload/preload.component';
import { NgIf } from '@angular/common';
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
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss',
})
export class AppComponent {
	title = 'front';

	loading = signal(false);

	constructor(
		private router: Router,
		private authenticationService: AuthenticationService,
	) {
		this.router.events.subscribe(event => {
			if (event instanceof RouteConfigLoadStart) {
				this.loading.set(true);
			} else if (event instanceof RouteConfigLoadEnd) {
				this.loading.set(false);
			}
		});

		this.authenticationService.checkAuthStatus().then(isAuth => {
			console.log('auth checkAuthStatus', isAuth);
		});
	}
}
