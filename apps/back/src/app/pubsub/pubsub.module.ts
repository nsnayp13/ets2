import { Global, Module } from '@nestjs/common';
import { pubSubProvider, PUB_SUB } from './pubsub.provider';

/**
 * Глобальный модуль для PubSub
 * Делает PubSub доступным во всех модулях приложения
 */
@Global()
@Module({
	providers: [pubSubProvider],
	exports: [PUB_SUB],
})
export class PubSubModule {}
