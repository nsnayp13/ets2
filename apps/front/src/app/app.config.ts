import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { userReducer } from './components/user/store/user.reducer';
import { UserEffects } from './components/user/store/user.effects';
import { callProviderReducer } from './components/call-provider/store/call-provider.reducer';
import { CallProviderEffects } from './components/call-provider/store/call-provider.effects';
import { userExtReducer } from './components/user-ext/store/user-ext.reducer';
import { UserExtEffects } from './components/user-ext/store/user-ext.effects';


export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideStore({
      userExts: userExtReducer,
      users: userReducer,
      callProviders: callProviderReducer,
    }),
    provideEffects([UserEffects, UserExtEffects, CallProviderEffects]),
    provideClientHydration(),
    provideRouter(appRoutes),
  ],
};
