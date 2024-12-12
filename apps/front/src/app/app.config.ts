import { ApplicationConfig, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { DefaultDataServiceConfig, provideEntityData, withEffects } from '@ngrx/data';
import { defaultDataServiceConfig, entityConfig } from './components/user-ext/user-ext.entity-metadata';
import { provideEffects } from '@ngrx/effects';
import { UserEffects } from './components/user/store/user.effects';
import { UserExtEffects } from './components/user-ext/store/user-ext.effects';
import { CallProviderEffects } from './components/call-provider/store/call-provider.effects';
import { callProviderReducer } from './components/call-provider/store/call-provider.reducer';
import { userReducer } from './components/user/store/user.reducer';
import { userExtReducer } from './components/user-ext/store/user-ext.reducer';


export const appConfig: ApplicationConfig = {
  providers: [
    { provide: DefaultDataServiceConfig, useValue: defaultDataServiceConfig },
    provideHttpClient(),
    provideStore({
      userExts: userExtReducer,
      users: userReducer,
      callProviders: callProviderReducer,
    }),
    provideEffects([UserEffects, UserExtEffects, CallProviderEffects]),
    provideClientHydration(),
    provideRouter(appRoutes),
    provideEntityData(entityConfig, withEffects()), // withEffects()
    provideStoreDevtools({
      maxAge: 25, // Retains last 25 states
      logOnly: !isDevMode(), // Restrict extension to log-only mode
      autoPause: true, // Pauses recording actions and state changes when the extension window is not open
      trace: false, //  If set to true, will include stack trace for every dispatched action, so you can see it in trace tab jumping directly to that part of code
      traceLimit: 75, // maximum stack trace frames to be stored (in case trace option was provided as true)
      connectInZone: true // If set to true, the connection is established within the Angular zone
    })
  ],
};
