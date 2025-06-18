import { inject, Injectable } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationStart, Router } from '@angular/router';
import { SessionService } from './session.service';
import { LocalStorageService } from './local-storage.service';
import { Client } from '../../shared/interfaces/client-localstorage';

@Injectable({ providedIn: 'root' })
export class HashRoutingService {
	session = inject(SessionService);
	localStorage = inject(LocalStorageService);
	clientStorage: Client | undefined;

	constructor(private router: Router) {
		this.router.events
			.pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
			.subscribe(event => {
				if (typeof window !== 'undefined') {
					const url = new URL(event.url, window.location.origin);

					// const sid = url.searchParams.get('sid');

					this.clientStorage = this.localStorage.getItem('client') ?? undefined;

					if (this.clientStorage?.logged_in_as?.id) {
						const loggedAsId = this.clientStorage.logged_in_as.id ?? '';

						if (loggedAsId) {
							const sid = this.session.findSidByUserId(String(loggedAsId));

							if (sid && !url.hash) {
								const newUrl = `${event.url}#sid=${sid}`;
								this.router.navigateByUrl(newUrl, { replaceUrl: true });
							}
						}
					}
				}
			});
	}
}
