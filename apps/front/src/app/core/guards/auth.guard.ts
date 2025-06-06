import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { AuthenticationService } from 'apps/front/src/app/core/services/authentication.service';
import { map, Observable, take } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
	public constructor(
		private readonly router: Router,
		private readonly authenticationService: AuthenticationService,
	) {}

	canActivate(): Observable<boolean> {
		return this.authenticationService.user$.pipe(
			take(1),
			map(user => {
				console.log('canActivate user', user);
				console.log(
					'canActivate user user !== null && user !== undefined',
					user !== null && user !== undefined && user,
				);

				if (user !== null && user !== undefined && user.id) {
					return true;
				} else {
					this.router.navigate(['/auth/sign-in']);
					return false;
				}
			}),
		);
	}
}
