import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { catchError, map, mergeMap, tap } from 'rxjs/operators';
import * as UserExtActions from './user-ext.actions';
import { UserExtResponse } from '@ets/types';
import { of } from 'rxjs';
import { UserExtService } from '../../../shared/api/service/user-ext.service';
import { environment } from '../../../../environments/environment';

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
        this.http.get<UserExtResponse[]>(`${environment.apiUrl}/user-ext`).pipe(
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
        this.userExtService.update(action.id, action.userExt).pipe(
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
          map(() => UserExtActions.deleteUserExtSuccess({ id: action.id })),
          catchError(error => of(UserExtActions.deleteUserExtFailure({ error })))
        )
      )
    )
  );

}
