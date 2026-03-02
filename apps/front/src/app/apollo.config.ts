import { Injector, TransferState } from '@angular/core';
import { HttpLink } from 'apollo-angular/http';
import {
	ApolloClientOptions,
	ApolloLink,
	from,
	InMemoryCache,
	NormalizedCacheObject,
	split,
} from '@apollo/client/core';
import { onError } from '@apollo/client/link/error';
import { setContext } from '@apollo/client/link/context';
import { getMainDefinition } from '@apollo/client/utilities';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { Client } from 'graphql-ws';
import { isPlatformBrowser } from '@angular/common';
import { AuthenticationService } from './core/services/authentication.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Notifications } from './core/constants/notifications.constants';
import { environment } from '@environments/environment';
import { AccountSignalStore } from './shared/signal-store/account.signal-store';
import { LayoutAccountContext } from './layout/services/layout-account-context.service';
import { WebSocketControllerService } from './core/services/websocket-controller.service';
import { APOLLO_STATE } from './core/services/apollo-state.service';

// Основной Apollo клиент для NestJS GraphQL
export function createApollo(
	httpLink: HttpLink,
	injector: Injector,
	platformId: object,
	transferState: TransferState,
): ApolloClientOptions<NormalizedCacheObject> {
	const isBrowser = isPlatformBrowser(platformId);
	const authLink = setContext((operation, { headers }) => {
		const authService = injector.get(AuthenticationService);
		const layoutContext = injector.get(LayoutAccountContext, { optional: true });
		const accountStore = injector.get(AccountSignalStore);

		// const token = authService.getRefreshToken();
		const token = authService.getAccessToken();

		// В site-layout источник аккаунта — LayoutAccountContext (AccountStore); иначе — AccountSignalStore
		const accountId = layoutContext?.accountId() ?? accountStore.accountDetail()?.id ?? null;

		const newHeaders = {
			...headers,
			Authorization: token ? `Bearer ${token}` : '',
		};

		// Добавляем имя GraphQL-операции для удобства дебага в DevTools
		newHeaders['X-GraphQL-Operation'] = operation.operationName || 'Unnamed';

		// Используем accountId из accountDetail для заголовка Account-Id
		if (accountId) {
			newHeaders['Account-Id'] = String(accountId);
		}

		return {
			headers: newHeaders,
		};
	});

	const errorLink = onError(({ graphQLErrors, networkError, operation }) => {
		const authService = injector.get(AuthenticationService);
		const notificationToastService = injector.get(NotificationToastService);
		const operationName = operation?.operationName || 'Unnamed';

		// Определяем тип операции (query, mutation, subscription)
		const definition = operation?.query ? getMainDefinition(operation.query) : null;
		const isSubscription =
			definition?.kind === 'OperationDefinition' && definition.operation === 'subscription';

		// Логируем ошибки для SSR
		if (!isBrowser) {
			if (networkError) {
				// eslint-disable-next-line no-console
				console.error(
					`[SSR GraphQL] Network error for ${operationName}:`,
					networkError.message || networkError,
				);
			}
			if (graphQLErrors && graphQLErrors.length > 0) {
				// eslint-disable-next-line no-console
				console.error(`[SSR GraphQL] GraphQL errors for ${operationName}:`, graphQLErrors);
			}
		}

		// ВАЖНО: Для подписок полностью игнорируем все ошибки, включая авторизацию
		// чтобы не было редиректа на страницу авторизации
		if (isSubscription && isBrowser) {
			// Для подписок не обрабатываем ошибки вообще
			return;
		}

		// Обработка networkError (например, когда сервер не отвечает или возвращает ошибку без сообщения)
		if (networkError && isBrowser) {
			const networkErrorMessage = networkError.message || String(networkError);
			// Если ошибка связана с авторизацией или это ошибка без сообщения при восстановлении
			if (
				networkErrorMessage.includes('401') ||
				networkErrorMessage.includes('Unauthorized') ||
				(networkErrorMessage.includes('Error message not found') &&
					operationName === 'GetProfile')
			) {
				// Для ошибок при восстановлении авторизации не показываем уведомление
				if (
					!(
						networkErrorMessage.includes('Error message not found') &&
						operationName === 'GetProfile'
					)
				) {
					notificationToastService.addToast(
						Notifications.APOLLO_UNAUTHENTICATED_TEXT || 'UNAUTHENTICATED',
						'warning',
					);
				}
				authService.logout();
			}
		}

		if (graphQLErrors) {
			for (const err of graphQLErrors) {
				// Обрабатываем случаи, когда сообщение об ошибке отсутствует
				const errorMessage = err.message || 'Unknown error';
				const extensions = err.extensions as Record<string, string | number> | undefined;
				const status = extensions?.['status'] || extensions?.['code'];

				// Обработка ошибок авторизации (только для запросов и мутаций)
				if (
					status === 'UNAUTHENTICATED' ||
					status === 'jwt expired' ||
					errorMessage === 'jwt expired' ||
					errorMessage === 'Unauthorized' ||
					errorMessage === 'Error message not found' // Обрабатываем ошибку без сообщения как возможную ошибку авторизации
				) {
					if (isBrowser) {
						// Для ошибок без сообщения при восстановлении авторизации не показываем уведомление
						if (
							errorMessage !== 'Error message not found' ||
							operationName !== 'GetProfile'
						) {
							notificationToastService.addToast(
								Notifications.APOLLO_UNAUTHENTICATED_TEXT || 'UNAUTHENTICATED',
								'warning',
							);
						}
						// Для ошибок без сообщения при восстановлении авторизации просто очищаем токен
						if (
							errorMessage === 'Error message not found' &&
							operationName === 'GetProfile'
						) {
							// Тихо очищаем авторизацию без показа уведомления
							authService.logout();
						} else {
							authService.logout();
						}
					}
				}
				// Обработка ошибки non-nullable field
				if (
					errorMessage &&
					errorMessage.includes('Cannot return null for non-nullable field')
				) {
					if (isBrowser) {
						notificationToastService.addToast(
							'Ошибка данных: сервер вернул null для обязательного поля. Обратитесь к администратору.',
							'error',
						);
					}
				}
			}
		}
	});

	// Выбираем URL в зависимости от платформы для nameLink
	const baseGraphqlUrl = isBrowser
		? `${environment.apiUrl}/graphql`
		: `${environment.apiUrlSsr || environment.apiUrl}/graphql`;

	// Добавляем operationName в query string, чтобы имя было видно в колонке Name в DevTools
	const nameLink = new ApolloLink((operation, forward) => {
		operation.setContext(({ uri }: { uri?: string }) => {
			const baseUri = uri || baseGraphqlUrl;
			const opName = operation.operationName || 'Unnamed';
			const sep = baseUri.includes('?') ? '&' : '?';
			return { uri: `${baseUri}${sep}op=${encodeURIComponent(opName)}` };
		});
		return forward ? forward(operation) : null;
	});

	// Логирование запросов GraphQL
	const loggingLink = new ApolloLink((operation, forward) => {
		const startTime = Date.now();
		const operationName = operation.operationName || 'Unnamed';
		const context = operation.getContext();
		const url = (context['uri'] as string) || baseGraphqlUrl;
		const prefix = isBrowser ? '[GraphQL]' : '[SSR GraphQL]';

		// Логируем начало запроса
		// eslint-disable-next-line no-console
		console.log(`${prefix} Starting: ${operationName} -> ${url}`);

		if (forward) {
			return forward(operation).map(response => {
				const duration = Date.now() - startTime;
				// Определяем статус по наличию ошибок
				const statusCode = response.errors && response.errors.length > 0 ? 'ERROR' : '200';

				// eslint-disable-next-line no-console
				console.log(`${prefix} ${operationName} - ${statusCode} - ${duration}ms - ${url}`);
				return response;
			});
		}
		return null;
	});

	// Создаем кэш и восстанавливаем состояние на клиенте
	const cache = new InMemoryCache({
		// Улучшенная конфигурация кэша для оффлайн режима
	});

	// На клиенте восстанавливаем кэш из TransferState
	if (isBrowser) {
		const state = transferState.get(APOLLO_STATE, null);
		if (state) {
			cache.restore(state);
		}
	}

	// Выбираем URL в зависимости от платформы: SSR использует внутренний адрес k3s, клиент - внешний
	const graphqlUrl = isBrowser
		? `${environment.apiUrl}/graphql`
		: `${environment.apiUrlSsr || environment.apiUrl}/graphql`;

	// Создаем HTTP link
	const httpLinkInstance = httpLink.create({ uri: graphqlUrl });

	// Создаем WebSocket link для subscriptions (только на клиенте)
	let link: ApolloLink;

	if (isBrowser) {
		// WebSocket URL (заменяем http на ws)
		const wsUrl = environment.apiUrl.replace(/^http/, 'ws') + '/graphql';

		const wsController = injector.get(WebSocketControllerService);
		wsController.setOptions({
			url: wsUrl,
			connectionParams: () => {
				const authService = injector.get(AuthenticationService);
				const layoutContext = injector.get(LayoutAccountContext, { optional: true });
				const accountSignalStore = injector.get(AccountSignalStore, { optional: true });
				const token = authService.getAccessToken();
				const accountId =
					layoutContext?.accountId() ?? accountSignalStore?.accountDetail()?.id ?? null;

				// eslint-disable-next-line no-console
				console.log('[GraphQL WS] connectionParams', {
					hasToken: !!token,
					accountId,
					source:
						layoutContext?.accountId() != null
							? 'LayoutAccountContext'
							: 'AccountSignalStore',
				});

				if (!token) {
					// eslint-disable-next-line no-console
					console.warn(
						'[GraphQL WS] No access token available, connection will be rejected',
					);
				}

				return {
					Authorization: token ? `Bearer ${token}` : '',
					'Account-Id': accountId ? String(accountId) : '',
				};
			},
			on: {
				error: (error: unknown) => {
					// eslint-disable-next-line no-console
					console.error('[GraphQL WS] Connection error:', error);
				},
				closed: (event: unknown) => {
					const closeEvent = event as CloseEvent;
					// eslint-disable-next-line no-console
					console.log('[GraphQL WS] Connection closed', {
						code: closeEvent?.code,
						reason: closeEvent?.reason,
						wasClean: closeEvent?.wasClean,
					});
				},
				opened: (socket: unknown) => {
					const ws = socket as WebSocket;
					// eslint-disable-next-line no-console
					console.log('[GraphQL WS] Connection opened', {
						readyState: ws?.readyState,
						protocol: ws?.protocol,
						url: ws?.url,
					});
				},
				connecting: () => {
					// eslint-disable-next-line no-console
					console.log('[GraphQL WS] Connecting...');
				},
			},
			shouldRetry: () => true,
			retryAttempts: Infinity,
			retryWait: async () => {
				await new Promise(resolve => setTimeout(resolve, 5000));
			},
		});

		// Proxy: при каждом subscribe получаем актуальный client (после disconnect — новый)
		const clientProxy = {
			subscribe: (
				args: Parameters<Client['subscribe']>[0],
				sinks: Parameters<Client['subscribe']>[1],
			) => wsController.getClient().subscribe(args, sinks),
			dispose: () => wsController.disconnect(),
		} as Client;
		const wsLink = new GraphQLWsLink(clientProxy);

		// Используем split для разделения запросов: subscriptions через WS, остальное через HTTP
		const splitLink = split(
			({ query }) => {
				const definition = getMainDefinition(query);
				return (
					definition.kind === 'OperationDefinition' &&
					definition.operation === 'subscription'
				);
			},
			wsLink,
			httpLinkInstance,
		);

		link = from([loggingLink, errorLink, authLink, nameLink, splitLink]);
	} else {
		// На SSR не используем WebSocket
		link = from([loggingLink, errorLink, authLink, nameLink, httpLinkInstance]);
	}

	return {
		cache,
		link,
		// Включаем SSR режим на сервере
		ssrMode: !isBrowser,
		// Настройки для оффлайн режима и SSR
		defaultOptions: {
			watchQuery: {
				fetchPolicy: 'cache-and-network',
				errorPolicy: 'all',
			},
			query: {
				// Используем cache-first для предотвращения двойных запросов при SSR
				// Resolver загружает данные на сервере, Apollo кэширует их,
				// и при гидратации на клиенте данные берутся из кэша
				fetchPolicy: 'cache-first',
				errorPolicy: 'all',
			},
		},
	};
}

// Apollo клиент для Hasura
export function createHasuraApollo(
	httpLink: HttpLink,
	injector: Injector,
): ApolloClientOptions<NormalizedCacheObject> {
	const authLink = setContext((_, { headers }) => {
		const newHeaders = {
			...headers,
			// Основной заголовок авторизации Hasura
			'x-hasura-admin-secret': environment.hasuraAdminSecret,
		};

		return {
			headers: newHeaders,
		};
	});

	const errorLink = onError(({ networkError }) => {
		const notificationToastService = injector.get(NotificationToastService);

		if (networkError) {
			notificationToastService.addToast('Ошибка соединения с сервером данных.', 'error');
		}
	});

	return {
		cache: new InMemoryCache({
			// Отдельный кэш для Hasура
			typePolicies: {
				// Можно настроить специфичные политики кэширования для Hasura
			},
		}),
		link: from([
			errorLink,
			authLink,
			httpLink.create({ uri: `${environment.hasuraGraphqlUrl}` }),
		]),
		defaultOptions: {
			watchQuery: {
				errorPolicy: 'all',
			},
			query: {
				errorPolicy: 'all',
			},
		},
	};
}
