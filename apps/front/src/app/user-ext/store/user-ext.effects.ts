import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { map, mergeMap, tap } from 'rxjs/operators';
import * as UserExtActions from './user-ext.actions';
import { User, UserExt } from '@ets/types';
import { UserActions } from './user-ext.actions';

@Injectable()
export class UserExtEffects {
  constructor(private actions$: Actions, private http: HttpClient) {}

  loadUserExts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserExtActions.loadUserExts),
      mergeMap(() =>
        this.http.get<UserExt[]>('http://localhost:3000/api/user-ext').pipe(
          tap(value => { console.log('Effects Ext', value) }),
          map(userExts => UserExtActions.loadUserExtsSuccess({ userExts }))
        )
      )
    )
  )

  loadUser$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserActions.loadUsers),
      mergeMap(() =>
        this.http.get<User[]>('http://localhost:3000/api/user').pipe(
          tap(value => { console.log('Effects User', value) }),
          map(users => UserExtActions.loadUsersSuccess({ users }))
        )
      )
    )
  );

}
