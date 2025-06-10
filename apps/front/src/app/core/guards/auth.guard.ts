import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';

import { map, Observable, take } from 'rxjs';
import { AuthenticationService } from '../services/authentication.service';

@Injectable(
  {
    providedIn:
      'root',
  },
)
export class AuthGuard
  implements
    CanActivate
{
  public constructor(
    private readonly router: Router,
    private readonly authenticationService: AuthenticationService,
  ) {}

  canActivate(): Observable<boolean> {
    return this.authenticationService.user$.pipe(
      take(
        1,
      ),
      map(
        user => {
          if (
            user !== null && user !== undefined && user.id
          ) {
            return true;
          } else {
            this.router.navigate(
              [
                '/auth/sign-in',
              ],
            );
            return false;
          }
        },
      ),
    );
  }
}
