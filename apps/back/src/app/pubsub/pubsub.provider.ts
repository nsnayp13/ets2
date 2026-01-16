import { RedisPubSub } from 'graphql-redis-subscriptions';
import { CoreConfig } from '@ets/config';

/**
 * PubSub singleton для GraphQL Subscriptions
 * Использует Redis для работы в кластере (несколько инстансов приложения)
 */
export const PUB_SUB = 'PUB_SUB';

/**
 * Создает экземпляр Redis PubSub для работы в кластере
 * @param coreConfig - Конфигурация с параметрами Redis
 * @returns Экземпляр RedisPubSub
 */
export function createRedisPubSub(coreConfig: CoreConfig): RedisPubSub {
	// Используем connection, чтобы RedisPubSub сам создал publisher/subscriber
	const connection = {
		host: coreConfig.redisHost,
		port: coreConfig.redisPort,
		password: coreConfig.redisPassword,
		username: coreConfig.redisUsername,
		maxRetriesPerRequest: null,
		retryStrategy: (times: number) => Math.min(times * 500, 10000),
		enableReadyCheck: true,
		reconnectOnError: (err: Error) => {
			const message = err.message.toLowerCase();
			return (
				message.includes('read only') ||
				message.includes('econnreset') ||
				message.includes('socket closed')
			);
		},
	};

	// Создаем RedisPubSub (publisher/subscriber создаются внутри)
	const pubSubInstance = new RedisPubSub({ connection });

	console.log('[PubSub Provider] Redis PubSub instance created for cluster support');

	return pubSubInstance;
}

/**
 * Провайдер для PubSub (будет создан в модуле с инжекцией CoreConfig)
 */
export const pubSubProvider = {
	provide: PUB_SUB,
	useFactory: (coreConfig: CoreConfig) => createRedisPubSub(coreConfig),
	inject: [CoreConfig],
};
