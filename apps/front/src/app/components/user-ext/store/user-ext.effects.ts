import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { catchError, map, mergeMap, tap } from 'rxjs/operators';
import * as UserExtActions from './user-ext.actions';
import { UserExtResponse } from '@ets/types';
import { addUserExt } from './user-ext.actions';
import { of } from 'rxjs';
import { UserExtService } from '../../../shared/api/service/user-ext.service';

@Injectable()
export class UserExtEffects {
  constructor(
    private actions$: Actions,
    private http: HttpClient,
    private userExtService: UserExtService
  ) {}

  loadUserExts$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserExtActions.loadUserExts),
      mergeMap(() =>
        this.http.get<UserExtResponse[]>('http://localhost:3000/api/user-ext').pipe(
          // tap(value => { console.log('Effects Ext', value) }),
          map(userExts => UserExtActions.loadUserExtsSuccess({ userExts }))
        )
      )
    )
  );

  addUserExt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserExtActions.addUserExt),
      mergeMap(action =>
        this.userExtService.add(action.userExt).pipe(
          tap(value => { console.log('Effects addUser$', value) }),
          map(userExt => UserExtActions.addUserExtSuccess({ userExt })),
          catchError(error => of(UserExtActions.addUserExtFailure({ error })))
        )
      )
    )
  );

  updateUserExt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserExtActions.updateUserExt),
      mergeMap(action =>
        this.userExtService.update(action.userExt).pipe(
          tap(value => { console.log('Effects updateUser$', value) }),
          map(userExt => UserExtActions.updateUserExtSuccess({ userExt })),
          catchError(error => of(UserExtActions.updateUserExtFailure({ error })))
        )
      )
    )
  );

  deleteUserExt$ = createEffect(() =>
    this.actions$.pipe(
      ofType(UserExtActions.deleteUserExt),
      mergeMap(action =>
        this.userExtService.delete(action.id).pipe(
          tap(value => { console.log('Effects deleteUser$', value) }),
          map(() => UserExtActions.deleteUserExtSuccess({ id: action.id })),
          catchError(error => of(UserExtActions.deleteUserExtFailure({ error })))
        )
      )
    )
  );

}
