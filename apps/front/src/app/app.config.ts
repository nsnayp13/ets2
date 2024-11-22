import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';
import { UserExtEffects } from './user-ext/store/user-ext.effects';
import { userExtReducer } from './user-ext/store/user-ext.reducer';


export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideStore({
      userExts: userExtReducer,
      users: userExtReducer,
    }),
    provideEffects(UserExtEffects),
    // provideEffects([UserExtEffects]),
    provideClientHydration(),
    provideRouter(appRoutes),
  ],
};
