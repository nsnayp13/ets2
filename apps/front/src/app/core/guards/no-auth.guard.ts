import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { filter, map, Observable, of, switchMap, take } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';
import { isPlatformServer } from '@angular/common';

@Injectable({ providedIn: 'root' })
export class NoAuthGuard implements CanActivate {
	private platformId = inject(PLATFORM_ID);
	private readonly router = inject(Router);
	private readonly authenticationService = inject(AuthenticationService);

	canActivate(): Observable<boolean> {
		if (isPlatformServer(this.platformId)) {
			return of(true); // На сервере всегда разрешаем, чтобы избежать проблем с SSR
		}
		// Ждём завершения restoreAuth() (как AuthGuard), иначе возможна гонка и 403/редирект
		return this.authenticationService.authRestored.pipe(
			filter(restored => restored),
			take(1),
			switchMap(() => this.authenticationService.user$),
			take(1),
			map(user => {
				if (user && user.id) {
					this.router.navigate(['/layout/main']);
					return false;
				}
				return true;
			}),
		);
	}
}
