import { inject } from '@angular/core';
import { HttpLink } from 'apollo-angular/http';
import { ApolloClientOptions, from, InMemoryCache, Operation, NextLink } from '@apollo/client/core';
import { onError } from '@apollo/client/link/error';
import { AuthenticationService } from './core/services/authentication.service';
import { NotificationToastService } from '@shared/services/notification-toast.service';
import { Notifications } from './core/constants/notifications.constants';

export function createApollo(): ApolloClientOptions<unknown> {
	const httpLink = inject(HttpLink);
	const notificationToastService = inject(NotificationToastService);

	const authService = inject(AuthenticationService);

	const authLink = (operation: Operation, forward: NextLink) => {
		const token = authService.getRefreshToken();
		if (token) {
			operation.setContext({
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
		}
		return forward(operation);
	};

	const errorLink = onError(({ graphQLErrors }) => {
		if (graphQLErrors) {
			for (const err of graphQLErrors) {
				const extensions = err.extensions as Record<string, string | number> | undefined;
				const status = extensions?.['status'] || extensions?.['code'];

				if (status === 'UNAUTHENTICATED') {
					notificationToastService.addToast(
						Notifications.APOLLO_UNAUTHENTICATED_TEXT || 'UNAUTHENTICATED',
						'warning',
					);
				}

				if (status === 401 || status === 'UNAUTHENTICATED') {
					authService.logout();
				}
			}
		}
	});

	return {
		cache: new InMemoryCache(),
		link: from([
			errorLink,
			authLink,
			httpLink.create({ uri: 'http://localhost:3000/api/graphql' }),
		]),
	};
}
