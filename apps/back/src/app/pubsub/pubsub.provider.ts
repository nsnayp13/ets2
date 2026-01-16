import { PubSub } from 'graphql-subscriptions';

/**
 * PubSub singleton для GraphQL Subscriptions
 */
export const PUB_SUB = 'PUB_SUB';

// Создаем экземпляр PubSub
const pubSubInstance = new PubSub();

// Проверяем доступные методы
console.log('[PubSub Provider] PubSub instance created');
console.log(
	'[PubSub Provider] PubSub methods:',
	Object.getOwnPropertyNames(Object.getPrototypeOf(pubSubInstance)),
);
console.log('[PubSub Provider] Has asyncIterator:', typeof (pubSubInstance as any).asyncIterator);
console.log('[PubSub Provider] Has subscribe:', typeof (pubSubInstance as any).subscribe);
console.log('[PubSub Provider] Has publish:', typeof (pubSubInstance as any).publish);

export const pubSubProvider = {
	provide: PUB_SUB,
	useValue: pubSubInstance,
};
