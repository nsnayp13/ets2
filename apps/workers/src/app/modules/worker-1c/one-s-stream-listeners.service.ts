// import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
// import Redis from 'ioredis';
// import { CoreConfig, REDIS_STREAMS } from '@ets/config';

// type StreamEntry = [id: string, fieldValues: string[]];
// type StreamResponse = Array<[stream: string, entries: StreamEntry[]]>;

// @Injectable()
// export class OneSStreamListenersService implements OnModuleInit, OnModuleDestroy {
// 	private readonly logger = new Logger(OneSStreamListenersService.name);

// 	private readonly streamKey = REDIS_STREAMS.ONE_S_REGISTER_RECORDS;
// 	private readonly groupName = 'one-s-listeners';
// 	private isShuttingDown = false;

// 	private adminClient: Redis;
// 	private consumerClients: { name: string; client: Redis }[] = [];
// 	private processedIds = new Set<string>();

// 	constructor(private readonly coreConfig: CoreConfig) {
// 		this.adminClient = this.createRedisClient('admin');
// 	}

// 	async onModuleInit(): Promise<void> {
// 		await this.ensureConsumerGroup();
// 		await this.startConsumers();
// 	}

// 	async onModuleDestroy(): Promise<void> {
// 		this.isShuttingDown = true;
// 		try {
// 			await Promise.all(
// 				this.consumerClients.map(async ({ client, name }) => {
// 					this.logger.warn(`Останавливаем consumer ${name}`);
// 					await client.quit();
// 				}),
// 			);
// 		} finally {
// 			await this.adminClient.quit();
// 			this.logger.warn('OneSStreamListenersService остановлен');
// 		}
// 	}

// 	private createRedisClient(context: string): Redis {
// 		const client = new Redis({
// 			host: this.coreConfig.redisHost,
// 			port: this.coreConfig.redisPort,
// 			username: this.coreConfig.redisUsername,
// 			password: this.coreConfig.redisPassword,
// 			maxRetriesPerRequest: null,
// 			retryStrategy: (times: number) => Math.min(times * 500, 10_000),
// 			enableReadyCheck: true,
// 			reconnectOnError: (err: Error) => {
// 				const message = err.message.toLowerCase();
// 				return (
// 					message.includes('read only') ||
// 					message.includes('econnreset') ||
// 					message.includes('socket closed')
// 				);
// 			},
// 		});

// 		client.on('ready', () => this.logger.log(`Redis ready (${context})`));
// 		client.on('end', () => this.logger.warn(`Redis connection ended (${context})`));
// 		client.on('error', (err: Error) =>
// 			this.logger.error(`Redis error (${context}): ${err.message}`, err.stack),
// 		);

// 		return client;
// 	}

// 	private async ensureConsumerGroup(): Promise<void> {
// 		try {
// 			await this.adminClient.xgroup(
// 				'CREATE',
// 				this.streamKey,
// 				this.groupName,
// 				'$',
// 				'MKSTREAM',
// 			);
// 			this.logger.warn(
// 				`Создана группа потребителей ${this.groupName} для стрима ${this.streamKey}`,
// 			);
// 		} catch (error) {
// 			const message = (error as Error).message || '';
// 			if (message.includes('BUSYGROUP')) {
// 				this.logger.warn(
// 					`Группа ${this.groupName} уже существует для стрима ${this.streamKey}`,
// 				);
// 			} else {
// 				this.logger.error(
// 					`Не удалось создать группу ${this.groupName}: ${message}`,
// 					(error as Error).stack,
// 				);
// 				throw error;
// 			}
// 		}
// 	}

// 	private async startConsumers(): Promise<void> {
// 		const instanceSuffix = String(process.pid);
// 		const consumerNames = [
// 			`listener-1-${instanceSuffix}`,
// 			`listener-2-${instanceSuffix}`,
// 			`listener-3-${instanceSuffix}`,
// 		];
// 		this.consumerClients = consumerNames.map(name => ({
// 			name,
// 			client: this.createRedisClient(name),
// 		}));

// 		await Promise.all(
// 			this.consumerClients.map(({ name, client }) => this.runConsumerLoop(name, client)),
// 		);
// 	}

// 	private async runConsumerLoop(consumerName: string, client: Redis): Promise<void> {
// 		this.logger.log(`Запуск consumer ${consumerName} для стрима ${this.streamKey}`);

// 		let lastId = '0'; // или "$" если хочешь начинать только с новых сообщений

// 		void (async () => {
// 			while (!this.isShuttingDown) {
// 				try {
// 					const response = (await client.xread(
// 						'COUNT',
// 						10, // максимум 10 сообщений за раз
// 						'BLOCK',
// 						10000, // ждать до 10 сек
// 						'STREAMS',
// 						this.streamKey,
// 						lastId,
// 					)) as StreamResponse | null;

// 					if (!response) {
// 						continue; // таймаут
// 					}

// 					for (const [, entries] of response) {
// 						for (const [id, fieldValues] of entries) {
// 							lastId = id; // запоминаем последний id
// 							const payload = this.parseFields(fieldValues);
// 							this.logger.warn(
// 								`[${consumerName}] Получено сообщение ${id}: ${JSON.stringify(payload)}`,
// 							);
// 						}
// 					}
// 				} catch (error) {
// 					if (!this.isShuttingDown) {
// 						this.logger.error(
// 							`[${consumerName}] Ошибка чтения из стрима: ${(error as Error).message}`,
// 							(error as Error).stack,
// 						);
// 					}
// 				}
// 			}
// 		})();
// 	}

// 	private parseFields(fieldValues: string[]): Record<string, unknown> {
// 		const result: Record<string, unknown> = {};
// 		for (let i = 0; i < fieldValues.length; i += 2) {
// 			const field = fieldValues[i];
// 			const value = fieldValues[i + 1];
// 			if (field === 'data') {
// 				try {
// 					result[field] = JSON.parse(value);
// 				} catch {
// 					result[field] = value;
// 				}
// 			} else {
// 				result[field] = value;
// 			}
// 		}
// 		return result;
// 	}
// }
