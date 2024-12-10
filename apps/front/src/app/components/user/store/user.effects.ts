import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { map, mergeMap, tap } from 'rxjs/operators';
import { UserResponse } from '@ets/types';
import { loadUsersSuccess, UserActions } from './user.actions';

@Injectable()
export class UserEffects {
  constructor(private actions$: Actions, private http: HttpClient) {}

  loadUser$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.loadUsers),
      mergeMap(() =>
        this.http.get<UserResponse[]>('http://localhost:3000/api/users').pipe(
          // tap(value => { console.log('Effects User', value) }),
          map(users => loadUsersSuccess({ users }))
        )
      )
    )
  );

}
