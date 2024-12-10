import { Injectable } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { HttpClient } from '@angular/common/http';
import { map, mergeMap, tap } from 'rxjs/operators';
import { CallProviderResponse } from '@ets/types';
import { CallProviderActions, loadCallProvidersSuccess } from './call-provider.action';

@Injectable()
export class CallProviderEffects {
  constructor(private actions$: Actions, private http: HttpClient) {}

  loadCallProvider$ = createEffect(() =>
    this.actions$.pipe(
      ofType(CallProviderActions.loadCallProviders),
      mergeMap(() =>
        this.http.get<CallProviderResponse[]>('http://localhost:3000/api/call-provider').pipe(
          // tap(value => { console.log('Effects CallProvider', value) }),
          map(callProviders => loadCallProvidersSuccess({ callProviders }))
        )
      )
    )
  );

}
