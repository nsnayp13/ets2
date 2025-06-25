import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { filter, map, Observable, of, switchMap, take } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';
import { isPlatformServer } from '@angular/common';

@Injectable({
	providedIn: 'root',
})
export class AuthGuard implements CanActivate {
	private platformId = inject(PLATFORM_ID);

	public constructor(
		private readonly router: Router,
		private readonly authenticationService: AuthenticationService,
	) {}

	canActivate(): Observable<boolean> {
		if (isPlatformServer(this.platformId)) {
			return of(true); // На сервере всегда разрешаем, чтобы избежать редиректа
		}
		return this.authenticationService.initialized$.pipe(
			filter(isInitialized => isInitialized),
			take(1),
			switchMap(() => this.authenticationService.user$),
			map(user => {
				if (user && user.id) {
					return true;
				} else {
					this.router.navigate(['/auth/sign-in']);
					return false;
				}
			}),
		);
	}
}
