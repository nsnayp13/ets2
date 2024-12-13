import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { map, mergeMap, tap } from 'rxjs/operators';
import { CallProviderResponse } from '@ets/types';
import { CallProviderActions, loadCallProvidersSuccess } from './call-provider.action';
import { environment } from '../../../../environments/environment';

@Injectable()
export class CallProviderEffects {
  constructor(private actions$: Actions, private http: HttpClient) {}

  loadCallProvider$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CallProviderActions.loadCallProviders),
      mergeMap(() =>
        this.http.get<CallProviderResponse[]>(`${environment.apiUrl}/call-provider`).pipe(
          // tap(value => { console.log('Effects CallProvider', value) }),
          map(callProviders => loadCallProvidersSuccess({ callProviders }))
        )
      )
    )
  );

}
