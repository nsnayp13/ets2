import { Injector } from '@angular/core';
import { HttpLink } from 'apollo-angular/http';
import {
	ApolloClientOptions,
	from,
	InMemoryCache,
	NormalizedCacheObject,
} from '@apollo/client/core';
import { onError } from '@apollo/client/link/error';
import { setContext } from '@apollo/client/link/context';
import { AuthenticationService } from './core/services/authentication.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Notifications } from './core/constants/notifications.constants';
import { SessionService } from './core/services/session.service';
import { OfflineService } from './core/services/offline.service';
import { OfflineLink } from './core/apollo/offline-link';

export function createApollo(
	httpLink: HttpLink,
	injector: Injector,
): ApolloClientOptions<NormalizedCacheObject> {
	const authLink = setContext((_, { headers }) => {
		const authService = injector.get(AuthenticationService);
		const sessionService = injector.get(SessionService);

		// const token = authService.getRefreshToken();
		const token = authService.getAccessToken();
		const session = sessionService.getSession();
		const userId = session?.user?.id ?? null;

		const newHeaders = {
			...headers,
			Authorization: token ? `Bearer ${token}` : '',
		};

		if (userId) {
			newHeaders['Account-Id'] = userId;
		}

		return {
			headers: newHeaders,
		};
	});

	const errorLink = onError(({ graphQLErrors }) => {
		const authService = injector.get(AuthenticationService);
		const notificationToastService = injector.get(NotificationToastService);

		if (graphQLErrors) {
			for (const err of graphQLErrors) {
				const extensions = err.extensions as Record<string, string | number> | undefined;
				const status = extensions?.['status'] || extensions?.['code'];

				//** Протестировать **/
				if (
					status === 'UNAUTHENTICATED' ||
					status === 'jwt expired' ||
					err.message === 'jwt expired'
				) {
					notificationToastService.addToast(
						Notifications.APOLLO_UNAUTHENTICATED_TEXT || 'UNAUTHENTICATED',
						'warning',
					);
					authService.logout();
				}
			}
		}
	});

	// Создаем оффлайн ссылку
	const offlineService = injector.get(OfflineService);
	const offlineLink = new OfflineLink(offlineService);

	return {
		cache: new InMemoryCache({
			// Улучшенная конфигурация кэша для оффлайн режима
			typePolicies: {
				Query: {
					fields: {
						// Настраиваем кэширование для конкретных полей
						productOffer: {
							merge: false, // Заменяем данные полностью
						},
					},
				},
			},
		}),
		link: from([
			errorLink,
			authLink,
			offlineLink, // Добавляем оффлайн обработку
			httpLink.create({ uri: 'http://localhost:3000/api/graphql' }),
		]),
		// Настройки для оффлайн режима
		defaultOptions: {
			watchQuery: {
				errorPolicy: 'all', // Показываем частичные данные даже при ошибках
				notifyOnNetworkStatusChange: true,
			},
			query: {
				errorPolicy: 'all',
				fetchPolicy: 'cache-first', // Сначала проверяем кэш
			},
		},
	};
}
