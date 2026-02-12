import {
	APP_INITIALIZER,
	ApplicationConfig,
	importProvidersFrom,
	inject,
	Injector,
	InjectionToken,
	isDevMode,
	PLATFORM_ID,
	TransferState,
} from '@angular/core';
import {
	PreloadAllModules,
	provideRouter,
	withPreloading,
	withViewTransitions,
} from '@angular/router';
import { appRoutes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { PHOTO_UPLOAD_API_URL } from '@shared/components/photo-upload/photo-upload.service';
import { environment } from '@environments/environment';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';
import { DefaultDataServiceConfig, provideEntityData, withEffects } from '@ngrx/data';
import { defaultDataServiceConfig, entityConfig } from './core/entity/entity-metadata';
import { provideEffects } from '@ngrx/effects';
import { provideServiceWorker } from '@angular/service-worker';
import { IConfig, provideEnvironmentNgxMask } from 'ngx-mask';
import { jwtInterceptor } from './core/interceptors/jwt.interceptor';
import { JWT_OPTIONS, JwtHelperService } from '@auth0/angular-jwt';
import { provideAnimations } from '@angular/platform-browser/animations';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';
import {
	AlertCircle,
	BookText,
	CalendarClock,
	ChartNoAxesCombined,
	CheckCircle,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronUp,
	CircleAlert,
	CircleHelp,
	Contact,
	FileText,
	FileUser,
	Gift,
	HelpCircle,
	History,
	Home,
	ListTodo,
	LogOut,
	LucideAngularModule,
	Mail,
	MapPinHouse,
	MonitorCog,
	Phone,
	Search,
	Settings,
	ShoppingCart,
	SlidersHorizontal,
	User,
	Warehouse,
	X,
} from 'lucide-angular';
import { provideApollo } from 'apollo-angular';
import { createApollo, createHasuraApollo } from './apollo.config';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { accountIdInterceptor } from './layout';
import { HttpLink } from 'apollo-angular/http';
import { NGX_ECHARTS_CONFIG } from 'ngx-echarts';
import { AuthenticationService } from './core/services/authentication.service';
import { ApolloClient } from '@apollo/client/core';

// InjectionToken для HASURA_APOLLO_CLIENT
export const HASURA_APOLLO_CLIENT = new InjectionToken<ApolloClient>('HASURA_APOLLO_CLIENT');

const maskConfig: Partial<IConfig> = {
	showMaskTyped: true, // Показывать маску при вводе
	clearIfNotMatch: true, // Очищать поле, если ввод не соответствует маске
	validation: true, // Включить валидацию
	thousandSeparator: ' ', // Разделитель тысяч
	decimalMarker: '.', // Разделитель десятичных
};

export const appConfig: ApplicationConfig = {
	providers: [
		{
			provide: NGX_ECHARTS_CONFIG,
			useValue: { echarts: () => import('echarts') }, // Provide the configuration here
		},
		{
			provide: APP_INITIALIZER,
			useFactory: (authService: AuthenticationService) => () => {
				// Только инициализируем сервис, восстановление авторизации происходит в AppComponent
				return authService.init();
			},
			deps: [AuthenticationService],
			multi: true,
		},
		{ provide: DefaultDataServiceConfig, useValue: defaultDataServiceConfig },
		{ provide: JWT_OPTIONS, useValue: JWT_OPTIONS },
		JwtHelperService,
		provideHttpClient(withFetch(), withInterceptors([jwtInterceptor, errorInterceptor, accountIdInterceptor])),
		// Настройка API URL для photo upload
		{ provide: PHOTO_UPLOAD_API_URL, useValue: `${environment.apiUrl}/files` },
		// Основной Apollo клиент для NestJS GraphQL
		provideApollo(() => {
			const httpLink = inject(HttpLink);
			const injector = inject(Injector);
			const platformId = inject(PLATFORM_ID);
			const transferState = inject(TransferState);
			return createApollo(httpLink, injector, platformId, transferState);
		}),
		// Apollo клиент для Hasura
		{
			provide: HASURA_APOLLO_CLIENT,
			useFactory: () => {
				const httpLink = inject(HttpLink);
				const injector = inject(Injector);
				const config = createHasuraApollo(httpLink, injector);
				return new ApolloClient(config);
			},
			deps: [HttpLink, Injector],
		},
		provideEnvironmentNgxMask(maskConfig), // maskConfig
		provideStore({}),
		provideEffects(),
		provideClientHydration(),
		provideRouter(appRoutes, withPreloading(PreloadAllModules), withViewTransitions()),
		provideEntityData(entityConfig, withEffects()),
		provideStoreDevtools({
			maxAge: 25, // Retains last 25 states
			logOnly: !isDevMode(), // Restrict extension to log-only mode
			autoPause: true, // Pauses recording actions and state changes when the extension window is not open
			trace: false, //  If set to true, will include stack trace for every dispatched action, so you can see it in trace tab jumping directly to that part of code
			traceLimit: 75, // maximum stack trace

			// frames to be stored (in case trace option was provided as true)
			connectInZone: true, // If set to true, the connection is established within the Angular zone
		}),
		provideServiceWorker('ngsw-worker.js', {
			enabled: !isDevMode(),
			registrationStrategy: 'registerWhenStable:30000',
		}),
		provideAnimations(),
		providePrimeNG({
			theme: {
				preset: definePreset(Aura, {
					semantic: {
						primary: {
							50: '{blue.50}',
							100: '{blue.100}',
							200: '{blue.200}',
							300: '{blue.300}',
							400: '{blue.400}',
							500: '{blue.500}',
							600: '{blue.600}',
							700: '{blue.700}',
							800: '{blue.800}',
							900: '{blue.900}',
							950: '{blue.950}',
						},
					},
				}),
				options: {
					darkModeSelector: false, // Отключаем темную тему полностью
				},
			},
		}),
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
				CheckCircle,
				CircleAlert,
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
