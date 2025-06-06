import { inject, Injectable } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationStart, Router } from '@angular/router';
import { SessionService } from './session.service';
import { LocalStorageService } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class HashRoutingService {
	session = inject(SessionService);
	localStorage = inject(LocalStorageService);
	clientStorage: any;

	constructor(private router: Router) {
		this.router.events
			.pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
			.subscribe(event => {
				if (typeof window !== 'undefined') {
					const url = new URL(event.url, window.location.origin);

					// const sid = url.searchParams.get('sid');

					this.clientStorage = this.localStorage.getItem('client') ?? undefined;

					const loggedAsId = this.clientStorage?.logged_in_as.id ?? '';

					if (loggedAsId) {
						console.log('loggedAsId', loggedAsId);
						console.log('loggedAsId', loggedAsId);

						const sid = this.session.findSidByUserId(String(loggedAsId));

						console.log('sid', sid);

						if (sid && !url.hash) {
							const newUrl = `${event.url}#sid=${sid}`;
							this.router.navigateByUrl(newUrl, { replaceUrl: true });
						}
					}
				}
			});
	}
}
