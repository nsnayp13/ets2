import { inject, Injectable } from '@angular/core';
import { filter } from 'rxjs';
import { NavigationStart, Router } from '@angular/router';
import { SessionService } from './session.service';
import { LocalStorageService } from './local-storage.service';

@Injectable({ providedIn: 'root' })
export class HashRoutingService {
	session = inject(SessionService);
	localStorage = inject(LocalStorageService);
	clientStorage: string | undefined;

	constructor(private router: Router) {
		this.router.events
			.pipe(filter((e): e is NavigationStart => e instanceof NavigationStart))
			.subscribe(event => {
				if (typeof window !== 'undefined') {
					const url = new URL(event.url, window.location.origin);

					// const sid = url.searchParams.get('sid');

					this.clientStorage = JSON.parse(localStorage.getItem('client') ?? '{}');

					const sid = this.session.findSidByUserId('12100');

					if (sid && !url.hash) {
						const newUrl = `${event.url}#sid=${sid}`;
						this.router.navigateByUrl(newUrl, { replaceUrl: true });
					}
				}
			});
	}
}
