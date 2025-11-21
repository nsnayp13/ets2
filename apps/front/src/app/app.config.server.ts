import { mergeApplicationConfig, ApplicationConfig, APP_INITIALIZER } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from '../../server.routes';
import { ApolloStateService } from './core/services/apollo-state.service';

const serverConfig: ApplicationConfig = {
	providers: [
		provideServerRendering(withRoutes(serverRoutes)),
		// Гарантируем создание ApolloStateService на сервере для извлечения кеша
		{
			provide: APP_INITIALIZER,
			useFactory: () => {
				return () => {
					// Сервис создается автоматически через providedIn: 'root'
					// Конструктор сервиса автоматически начнет отслеживать стабилизацию
				};
			},
			deps: [ApolloStateService],
			multi: true,
		},
	],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
