import { ApplicationConfig, importProvidersFrom, inject, isDevMode } from '@angular/core';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import {
	DefaultDataServiceConfig,
	HttpUrlGenerator,
	provideEntityData,
	withEffects,
} from '@ngrx/data';
import { defaultDataServiceConfig, entityConfig } from './core/entity/entity-metadata';
import { provideEffects } from '@ngrx/effects';
import { provideServiceWorker } from '@angular/service-worker';
import { IConfig, provideEnvironmentNgxMask } from 'ngx-mask';
import { jwtInterceptor } from '@app/core/interceptors/jwt.interceptor';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { CustomHttpUrlGeneratorService } from '@app/core/entity/custom-http-url-generator.service';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
	ChevronDown,
	ChevronRight,
	LucideAngularModule,
	User,
	Search,
	History,
	ShoppingCart,
	CircleHelp,
	AlertCircle,
	HelpCircle,
	FileText,
	Contact,
	Gift,
	LogOut,
	FileUser,
	SlidersHorizontal,
	MonitorCog,
	ChartNoAxesCombined,
	BookText,
	ListTodo,
	Warehouse,
	Phone,
	CalendarClock,
	MapPinHouse,
	ChevronUp,
	Mail,
	Home,
	ChevronLeft,
	Settings,
	X,
} from 'lucide-angular';
import { provideContacts } from '@app/pages/site/contacts/ngrx-data/contacts-entity-metadata';
import { provideApollo } from 'apollo-angular';
import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache } from '@apollo/client';
import { environment } from '@environments/environment';

const maskConfig: Partial<IConfig> = {
	showMaskTyped: true, // Показывать маску при вводе
	clearIfNotMatch: true, // Очищать поле, если ввод не соответствует маске
	validation: true, // Включить валидацию
	thousandSeparator: ' ', // Разделитель тысяч
	decimalMarker: '.', // Разделитель десятичных
};

export const appConfig: ApplicationConfig = {
	providers: [
		{ provide: DefaultDataServiceConfig, useValue: defaultDataServiceConfig },
		{ provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
		JwtHelperService,
		{ provide: HttpUrlGenerator, useClass: CustomHttpUrlGeneratorService },
		provideHttpClient(withInterceptors([jwtInterceptor])),
    provideApollo(() => {
      const httpLink = inject(HttpLink);

      return {
        cache: new InMemoryCache(),
        link: httpLink.create({
          uri: 'http://localhost:3000/graphql',
        }),
      };
    }),
		provideEnvironmentNgxMask(maskConfig), // maskConfig
		provideStore({}),
		provideEffects(),
		provideClientHydration(),
		provideRouter(appRoutes),
		provideEntityData(entityConfig, withEffects()),
		provideStoreDevtools({
			maxAge: 25, // Retains last 25 states
			logOnly: !isDevMode(), // Restrict extension to log-only mode
			autoPause: true, // Pauses recording actions and state changes when the extension window is not open
			trace: false, //  If set to true, will include stack trace for every dispatched action, so you can see it in trace tab jumping directly to that part of code
			traceLimit: 75, // maximum stack trace frames to be stored (in case trace option was provided as true)
			connectInZone: true, // If set to true, the connection is established within the Angular zone
		}),
		provideServiceWorker('ngsw-worker.js', {
			enabled: !isDevMode(),
			registrationStrategy: 'registerWhenStable:30000',
		}),
    provideContacts,
		provideAnimations(),
		importProvidersFrom(
			LucideAngularModule.pick({
				ChevronRight,
				ChevronLeft,
				ChevronDown,
				ChevronUp,
				User,
				Search,
				History,
				ShoppingCart,
				CircleHelp,
				HelpCircle,
				AlertCircle,
				FileText,
				Contact,
				Gift,
				LogOut,
				FileUser,
				Home,
				Settings,
				X,
				SlidersHorizontal,
				MonitorCog,
				ChartNoAxesCombined,
				BookText,
				ListTodo,
				CalendarClock,
				Phone,
				Mail,
				Warehouse,
				MapPinHouse,
			}),
		),
	],
};
