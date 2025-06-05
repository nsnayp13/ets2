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
					// const id = 123;

					// const sid = 'sid=f6fbc139-a52b-4e24-bf84-f3ef33609b62';

					// console.log('Сервис хеш sid', sid);
					// console.log('Сервис хеш url.hash', url.hash);
					// console.log('Сервис хеш event.url', event.url);

					this.clientStorage = JSON.parse(localStorage.getItem('client') ?? '{}');

					console.log('Сервис хеш this.clientStorage', this.clientStorage);

					const sid = this.session.findSidByUserId('12100');

					console.log('Сервис хеi session 121000', this.session.findSidByUserId('12100'));
					console.log('Сервис хеi session getSession', this.session.getSession());

					if (sid && !url.hash) {
						// Добавим хеш в URL вручную
						const newUrl = `${event.url}#sid=${sid}`;
						this.router.navigateByUrl(newUrl, { replaceUrl: true });
					}
				}
			});
	}
}
