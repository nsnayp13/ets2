import { Global, Module } from '@nestjs/common';
import { pubSubProvider, PUB_SUB } from './pubsub.provider';
import { EnvConfigModule } from '@ets/config';

/**
 * Глобальный модуль для PubSub
 * Делает PubSub доступным во всех модулях приложения
 * Использует Redis для работы в кластере (несколько инстансов приложения)
 */
@Global()
@Module({
	imports: [EnvConfigModule],
	providers: [pubSubProvider],
	exports: [PUB_SUB],
})
export class PubSubModule {}
