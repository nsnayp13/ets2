import { Injectable, Logger, Inject, Optional } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ChatGptService } from '../chatgpt/chatgpt.service';
import { FileStorageService } from '../file-storage/file-storage.service';
import { OfferRequestService } from './offer-request.service';
import { OfferRequestItemRepository } from './offer-request-item.repository';
import { ChatGptMessage, ChatGptTool, ChatGptToolCall } from '../chatgpt/chatgpt.interface';
import { OfferRequestMessageEntity } from './offer-request-message.entity';
import { MessageRole, AttachmentType } from './offer-request.types';
import { HitEntity } from '../hit/hit.entity';
import { AccountEntity } from '../account/account.entity';
import { ItemEntity } from '../item/item.entity';
import { OfferEntity } from '../offer/offer.entity';
import { ProductQb } from '../product/product.qb';
import { OfferQb } from '../offer/offer.qb';
import { ProductService } from '../product/product.service';

/**
 * OfferRequestAI Service
 *
 * @description Оркестратор AI логики для работы с проценками.
 * Обрабатывает мультимодальный ввод (текст/аудио/фото), взаимодействует с ChatGPT,
 * выполняет tool calls и сохраняет историю чата.
 */
// Константа для PubSub (импортируется из бэкенда, если доступен)
const PUB_SUB = 'PUB_SUB';

@Injectable()
export class OfferRequestAIService {
	private readonly logger = new Logger(OfferRequestAIService.name);

	constructor(
		private readonly chatGptService: ChatGptService,
		private readonly fileStorageService: FileStorageService,
		private readonly offerRequestService: OfferRequestService,
		private readonly offerRequestItemRepo: OfferRequestItemRepository,
		private readonly em: EntityManager,
		private readonly productQb: ProductQb,
		private readonly offerQb: OfferQb,
		private readonly productService: ProductService,
		@Optional() @Inject(PUB_SUB) private readonly pubSub?: any,
	) {
		if (this.pubSub) {
			this.logger.log('PubSub injected successfully');
		} else {
			this.logger.warn('PubSub not injected - subscriptions will not work');
		}
	}

	/**
	 * Определение доступных tools для ChatGPT
	 */
	private getAvailableTools(): ChatGptTool[] {
		return [
			{
				type: 'function',
				function: {
					name: 'searchProduct',
					description:
						'Поиск товаров по артикулу или названию. Возвращает список найденных товаров с ID, артикулом, брендом и названием.',
					parameters: {
						type: 'object',
						properties: {
							query: {
								type: 'string',
								description: 'Артикул или название товара для поиска',
							},
							brand: {
								type: 'string',
								description: 'Бренд товара (опционально)',
							},
						},
						required: ['query'],
					},
				},
			},
			{
				type: 'function',
				function: {
					name: 'addProduct',
					description:
						'Добавить товар в список текущей проценки (работает в контексте проценки, указанной в системном сообщении). Требуется productId и hitId из результата searchProduct.',
					parameters: {
						type: 'object',
						properties: {
							productId: {
								type: 'number',
								description: 'ID товара из результата поиска',
							},
							hitId: {
								type: 'number',
								description: 'Hit ID товара из результата поиска',
							},
							quantity: {
								type: 'number',
								description: 'Количество товара',
							},
						},
						required: ['productId', 'hitId', 'quantity'],
					},
				},
			},
			{
				type: 'function',
				function: {
					name: 'removeProduct',
					description:
						'Удалить товар из списка текущей проценки (работает в контексте проценки, указанной в системном сообщении) по ID товара в проценке.',
					parameters: {
						type: 'object',
						properties: {
							itemId: {
								type: 'number',
								description: 'ID товара в проценке (OfferRequestItem ID)',
							},
						},
						required: ['itemId'],
					},
				},
			},
			{
				type: 'function',
				function: {
					name: 'addToBasket',
					description:
						'Добавить товар в корзину текущей проценки (работает в контексте проценки, указанной в системном сообщении). Требуется offerId из предложений товара.',
					parameters: {
						type: 'object',
						properties: {
							offerId: {
								type: 'number',
								description: 'ID предложения (offer) для добавления в корзину',
							},
							quantity: {
								type: 'number',
								description: 'Количество товара',
							},
							hitId: {
								type: 'number',
								description: 'Hit ID товара',
							},
						},
						required: ['offerId', 'quantity', 'hitId'],
					},
				},
			},
			{
				type: 'function',
				function: {
					name: 'getOfferRequestItems',
					description:
						'Получить все товары (items) текущей проценки. Возвращает список товаров с ID, артикулом, брендом, названием и количеством.',
					parameters: {
						type: 'object',
						properties: {},
						required: [],
					},
				},
			},
			{
				type: 'function',
				function: {
					name: 'updateOfferRequestItem',
					description:
						'Обновить товар в текущей проценке (работает в контексте проценки, указанной в системном сообщении): изменить количество или порядок отображения.',
					parameters: {
						type: 'object',
						properties: {
							itemId: {
								type: 'number',
								description: 'ID товара в проценке (OfferRequestItem ID)',
							},
							quantity: {
								type: 'number',
								description: 'Новое количество товара (опционально)',
							},
							order: {
								type: 'number',
								description: 'Новый порядок отображения товара (опционально)',
							},
						},
						required: ['itemId'],
					},
				},
			},
		];
	}

	/**
	 * Обработка сообщения пользователя (текст/аудио/фото)
	 *
	 * @param input - Входные данные
	 * @returns Ответ ассистента
	 */
	/**
	 * Сохранить сообщение пользователя и отправить pubsub (быстро, без ожидания GPT)
	 */
	async saveUserMessage(input: {
		offerRequestId: number;
		accountId: number;
		text?: string;
		audioFile?: { buffer: Buffer; mimeType: string };
		imageFile?: { buffer: Buffer; mimeType: string };
	}): Promise<OfferRequestMessageEntity> {
		const { offerRequestId, text, audioFile, imageFile } = input;

		this.logger.log(`Saving user message for offer request ${offerRequestId}`);

		let userMessage = text || '';
		let attachmentType: AttachmentType = AttachmentType.NONE;
		let attachmentUrl: string | undefined;

		// Обработка аудио - транскрипция через Whisper
		if (audioFile) {
			this.logger.debug('Processing audio file');
			const extension = this.fileStorageService.getExtensionFromMimeType(audioFile.mimeType);

			// Валидация размера
			if (!this.fileStorageService.validateFileSize(audioFile.buffer, 'audio')) {
				throw new Error('Audio file size exceeds maximum allowed (10MB)');
			}

			// Транскрипция
			const transcribedText = await this.chatGptService.transcribeAudio(
				audioFile.buffer,
				extension,
			);
			userMessage = transcribedText;

			// Сохранение файла
			attachmentUrl = await this.fileStorageService.saveFile(
				audioFile.buffer,
				'audio',
				extension,
			);
			attachmentType = AttachmentType.AUDIO;

			this.logger.debug(`Audio transcribed: "${transcribedText}"`);
		}

		// Обработка изображения - анализ через Vision API
		if (imageFile) {
			this.logger.debug('Processing image file');

			// Валидация размера
			if (!this.fileStorageService.validateFileSize(imageFile.buffer, 'image')) {
				throw new Error('Image file size exceeds maximum allowed (5MB)');
			}

			// Анализ изображения
			const analysisResult = await this.chatGptService.analyzeImageForProducts(
				imageFile.buffer,
			);

			// Сохранение файла
			const extension = this.fileStorageService.getExtensionFromMimeType(imageFile.mimeType);
			attachmentUrl = await this.fileStorageService.saveFile(
				imageFile.buffer,
				'image',
				extension,
			);
			attachmentType = AttachmentType.IMAGE;

			// Формируем текст из распознанных товаров
			if (analysisResult.products.length > 0) {
				const productsText = analysisResult.products
					.map(
						p =>
							`Артикул: ${p.article}${p.brand ? `, бренд: ${p.brand}` : ''}${p.quantity ? `, количество: ${p.quantity}` : ''}`,
					)
					.join('\n');
				userMessage = `На изображении найдены следующие товары:\n${productsText}`;
			} else {
				userMessage = 'На изображении не найдено товаров';
			}

			this.logger.debug(`Image analyzed: found ${analysisResult.products.length} products`);
		}

		if (!userMessage) {
			throw new Error('No message content provided (text, audio, or image required)');
		}

		// Сохраняем сообщение пользователя в БД
		const userMessageEntity = await this.offerRequestService.addMessage({
			offerRequestId,
			role: MessageRole.USER,
			content: userMessage,
			attachmentType,
			attachmentUrl,
		});

		// Публикуем событие для подписчиков (если PubSub доступен)
		if (this.pubSub) {
			this.logger.log(`Publishing user message ${userMessageEntity.id} to pubsub`);
			const messagePayload = {
				id: userMessageEntity.id,
				offerRequestId: userMessageEntity.offerRequest.id,
				role: userMessageEntity.role,
				content: userMessageEntity.content,
				attachmentType: userMessageEntity.attachmentType,
				attachmentUrl: userMessageEntity.attachmentUrl,
				dateCreate: userMessageEntity.dateCreate,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestMessageAdded', {
				offerRequestMessageAdded: messagePayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'message',
					offerRequestId: userMessageEntity.offerRequest.id,
					message: messagePayload,
				},
			});

			this.logger.log(`Published user message ${userMessageEntity.id} to pubsub`);
		} else {
			this.logger.warn(
				`PubSub not available, skipping publish for message ${userMessageEntity.id}`,
			);
		}

		return userMessageEntity;
	}

	/**
	 * Отправить статусное сообщение в подписку
	 */
	private async publishStatus(
		offerRequestId: number,
		status: 'typing' | 'analyzing' | 'processing' | 'searching' | 'thinking',
		action: 'show' | 'hide',
		message?: string,
	): Promise<void> {
		if (!this.pubSub) {
			return;
		}

		try {
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'status',
					offerRequestId,
					status: {
						offerRequestId,
						status,
						action,
						message,
					},
				},
			});
			this.logger.debug(
				`Published status event: ${status} (action: ${action}) for offer request ${offerRequestId}`,
			);
		} catch (error) {
			this.logger.error(`Failed to publish status event: ${error.message}`);
		}
	}

	/**
	 * Обработать ответ GPT в фоне (после сохранения сообщения пользователя)
	 */
	async processAIResponse(input: {
		offerRequestId: number;
		accountId: number;
		userMessage: string;
	}): Promise<void> {
		const { offerRequestId, accountId, userMessage } = input;

		try {
			// Отправляем статус "печатаю" в начале обработки
			await this.publishStatus(offerRequestId, 'typing', 'show', 'Печатаю...');
			// Получаем последние 10 сообщений для GPT (отсортированы по ID DESC - новые первыми)
			const messages = await this.offerRequestService.getMessagesForGPT(offerRequestId, 10);
			// Переворачиваем массив для GPT (старые должны быть первыми для контекста)
			const messagesReversed = [...messages].reverse();
			const chatMessages = this.convertMessagesToGPTFormat(messagesReversed);

			// Добавляем системное сообщение с контекстом проценки
			chatMessages.unshift({
				role: 'system',
				content: `Ты помощник для работы с проценкой (offer request) ID: ${offerRequestId}. Ты работаешь в рамках этой конкретной проценки. Все операции с товарами (добавление, удаление, обновление) выполняются в контексте этой проценки. Используй доступные tools для работы с товарами проценки.

ВАЖНО: Все артикулы товаров нужно писать БЕЗ точек и запятых. Например, если артикул "123.456" или "123,456", нужно использовать "123456".`,
				tool_calls: undefined,
			});

			// Добавляем текущее сообщение пользователя
			chatMessages.push({
				role: MessageRole.USER,
				content: userMessage,
				tool_calls: undefined,
			});

			// Отправляем в ChatGPT с tools
			const tools = this.getAvailableTools();
			let assistantResponse = await this.chatGptService.sendMessageWithTools(
				chatMessages,
				tools,
				{
					model: 'gpt-4o-mini',
					temperature: 0.2,
				},
			);

			// Обработка tool calls (если есть)
			let maxIterations = 5; // Защита от бесконечного цикла
			while (
				assistantResponse.toolCalls &&
				assistantResponse.toolCalls.length > 0 &&
				maxIterations > 0
			) {
				this.logger.debug(
					`Processing ${assistantResponse.toolCalls.length} tool calls (iteration ${6 - maxIterations})`,
				);

				// Отправляем статус "анализирую" при обработке tool calls
				await this.publishStatus(
					offerRequestId,
					'analyzing',
					'show',
					'Анализирую запрос...',
				);

				// Добавляем ответ ассистента с tool calls в историю
				chatMessages.push({
					role: MessageRole.ASSISTANT,
					content: assistantResponse.content,
					tool_calls: assistantResponse.toolCalls,
				});

				// Выполняем каждый tool call
				for (const toolCall of assistantResponse.toolCalls) {
					// Определяем статус в зависимости от типа tool call
					let statusMessage = 'Обрабатываю...';
					if (toolCall.function.name === 'searchProduct') {
						statusMessage = 'Ищу товары...';
						await this.publishStatus(
							offerRequestId,
							'searching',
							'show',
							statusMessage,
						);
					} else if (
						toolCall.function.name === 'addProduct' ||
						toolCall.function.name === 'addToBasket'
					) {
						statusMessage = 'Добавляю товар...';
						await this.publishStatus(
							offerRequestId,
							'processing',
							'show',
							statusMessage,
						);
					} else {
						await this.publishStatus(
							offerRequestId,
							'processing',
							'show',
							statusMessage,
						);
					}

					const toolResult = await this.executeToolCall(
						toolCall,
						offerRequestId,
						accountId,
					);

					// Добавляем результат tool call в историю
					chatMessages.push({
						role: 'tool',
						content: JSON.stringify(toolResult),
						tool_call_id: toolCall.id,
						tool_calls: undefined,
					});
				}

				// Отправляем статус "думаю" перед следующим запросом к GPT
				await this.publishStatus(offerRequestId, 'thinking', 'show', 'Думаю...');

				// Запрашиваем следующий ответ от ChatGPT
				assistantResponse = await this.chatGptService.sendMessageWithTools(
					chatMessages,
					tools,
					{
						model: 'gpt-4o-mini',
						temperature: 0.2,
					},
				);

				maxIterations--;
			}

			if (maxIterations === 0) {
				this.logger.warn('Max tool call iterations reached');
			}

			const finalResponse =
				assistantResponse.content || 'Не удалось получить ответ от ассистента';

			// Скрываем статус перед отправкой финального ответа
			await this.publishStatus(offerRequestId, 'typing', 'hide');

			// Сохраняем финальный ответ ассистента в БД
			const assistantMessageEntity = await this.offerRequestService.addMessage({
				offerRequestId,
				role: MessageRole.ASSISTANT,
				content: finalResponse,
			});

			// Публикуем событие для подписчиков (если PubSub доступен)
			if (this.pubSub) {
				this.logger.log(
					`Publishing assistant message ${assistantMessageEntity.id} to pubsub`,
				);
				const messagePayload = {
					id: assistantMessageEntity.id,
					offerRequestId: assistantMessageEntity.offerRequest.id,
					role: assistantMessageEntity.role,
					content: assistantMessageEntity.content,
					attachmentType: assistantMessageEntity.attachmentType,
					attachmentUrl: assistantMessageEntity.attachmentUrl,
					dateCreate: assistantMessageEntity.dateCreate,
				};

				// Публикуем в старую подписку для обратной совместимости
				await this.pubSub.publish('offerRequestMessageAdded', {
					offerRequestMessageAdded: messagePayload,
				});

				// Публикуем в объединенную подписку
				await this.pubSub.publish('offerRequestEvent', {
					offerRequestEvent: {
						type: 'message',
						offerRequestId: assistantMessageEntity.offerRequest.id,
						message: messagePayload,
					},
				});

				this.logger.log(
					`Published assistant message ${assistantMessageEntity.id} to pubsub`,
				);
			} else {
				this.logger.warn(
					`PubSub not available, skipping publish for assistant message ${assistantMessageEntity.id}`,
				);
			}

			this.logger.log(
				`Processed AI response for offer request ${offerRequestId}: ${finalResponse.substring(0, 100)}...`,
			);
		} catch (error) {
			// Скрываем статус при ошибке
			await this.publishStatus(offerRequestId, 'typing', 'hide');

			this.logger.error(
				`Error processing AI response for offer request ${offerRequestId}:`,
				error,
			);
			throw error;
		}
	}

	/**
	 * @deprecated Используйте saveUserMessage + processAIResponse вместо этого метода
	 */
	async processUserMessage(input: {
		offerRequestId: number;
		accountId: number;
		text?: string;
		audioFile?: { buffer: Buffer; mimeType: string };
		imageFile?: { buffer: Buffer; mimeType: string };
	}): Promise<string> {
		const { offerRequestId, accountId, text, audioFile, imageFile } = input;

		this.logger.log(`Processing message for offer request ${offerRequestId}`);

		let userMessage = text || '';
		let attachmentType: AttachmentType = AttachmentType.NONE;
		let attachmentUrl: string | undefined;

		// Обработка аудио - транскрипция через Whisper
		if (audioFile) {
			this.logger.debug('Processing audio file');
			const extension = this.fileStorageService.getExtensionFromMimeType(audioFile.mimeType);

			// Валидация размера
			if (!this.fileStorageService.validateFileSize(audioFile.buffer, 'audio')) {
				throw new Error('Audio file size exceeds maximum allowed (10MB)');
			}

			// Транскрипция
			const transcribedText = await this.chatGptService.transcribeAudio(
				audioFile.buffer,
				extension,
			);
			userMessage = transcribedText;

			// Сохранение файла
			attachmentUrl = await this.fileStorageService.saveFile(
				audioFile.buffer,
				'audio',
				extension,
			);
			attachmentType = AttachmentType.AUDIO;

			this.logger.debug(`Audio transcribed: "${transcribedText}"`);
		}

		// Обработка изображения - анализ через Vision API
		if (imageFile) {
			this.logger.debug('Processing image file');

			// Валидация размера
			if (!this.fileStorageService.validateFileSize(imageFile.buffer, 'image')) {
				throw new Error('Image file size exceeds maximum allowed (5MB)');
			}

			// Анализ изображения
			const analysisResult = await this.chatGptService.analyzeImageForProducts(
				imageFile.buffer,
			);

			// Сохранение файла
			const extension = this.fileStorageService.getExtensionFromMimeType(imageFile.mimeType);
			attachmentUrl = await this.fileStorageService.saveFile(
				imageFile.buffer,
				'image',
				extension,
			);
			attachmentType = AttachmentType.IMAGE;

			// Формируем текст из распознанных товаров
			if (analysisResult.products.length > 0) {
				const productsText = analysisResult.products
					.map(
						p =>
							`Артикул: ${p.article}${p.brand ? `, бренд: ${p.brand}` : ''}${p.quantity ? `, количество: ${p.quantity}` : ''}`,
					)
					.join('\n');
				userMessage = `На изображении найдены следующие товары:\n${productsText}`;
			} else {
				userMessage = 'На изображении не найдено товаров';
			}

			this.logger.debug(`Image analyzed: found ${analysisResult.products.length} products`);
		}

		if (!userMessage) {
			throw new Error('No message content provided (text, audio, or image required)');
		}

		// Сохраняем сообщение пользователя в БД
		const userMessageEntity = await this.offerRequestService.addMessage({
			offerRequestId,
			role: MessageRole.USER,
			content: userMessage,
			attachmentType,
			attachmentUrl,
		});

		// Публикуем событие для подписчиков (если PubSub доступен)
		if (this.pubSub) {
			const messagePayload = {
				id: userMessageEntity.id,
				offerRequestId: userMessageEntity.offerRequest.id,
				role: userMessageEntity.role,
				content: userMessageEntity.content,
				attachmentType: userMessageEntity.attachmentType,
				attachmentUrl: userMessageEntity.attachmentUrl,
				dateCreate: userMessageEntity.dateCreate,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestMessageAdded', {
				offerRequestMessageAdded: messagePayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'message',
					offerRequestId: userMessageEntity.offerRequest.id,
					message: messagePayload,
				},
			});
		}

		// Получаем последние 10 сообщений для GPT (отсортированы по ID DESC - новые первыми)
		const messages = await this.offerRequestService.getMessagesForGPT(offerRequestId, 10);
		// Переворачиваем массив для GPT (старые должны быть первыми для контекста)
		const messagesReversed = [...messages].reverse();
		const chatMessages = this.convertMessagesToGPTFormat(messagesReversed);

		// Добавляем системное сообщение с контекстом проценки
		chatMessages.unshift({
			role: 'system',
			content: `Ты помощник для работы с проценкой (offer request) ID: ${offerRequestId}. Ты работаешь в рамках этой конкретной проценки. Все операции с товарами (добавление, удаление, обновление) выполняются в контексте этой проценки. Используй доступные tools для работы с товарами проценки.

ВАЖНО: Все артикулы товаров нужно писать БЕЗ точек и запятых. Например, если артикул "123.456" или "123,456", нужно использовать "123456".`,
			tool_calls: undefined,
		});

		// Добавляем текущее сообщение пользователя
		chatMessages.push({
			role: MessageRole.USER,
			content: userMessage,
			tool_calls: undefined,
		});

		// Отправляем в ChatGPT с tools
		const tools = this.getAvailableTools();
		let assistantResponse = await this.chatGptService.sendMessageWithTools(
			chatMessages,
			tools,
			{
				model: 'gpt-4o-mini',
				temperature: 0.2,
			},
		);

		// Обработка tool calls (если есть)
		let maxIterations = 5; // Защита от бесконечного цикла
		while (
			assistantResponse.toolCalls &&
			assistantResponse.toolCalls.length > 0 &&
			maxIterations > 0
		) {
			this.logger.debug(
				`Processing ${assistantResponse.toolCalls.length} tool calls (iteration ${6 - maxIterations})`,
			);

			// Добавляем ответ ассистента с tool calls в историю
			chatMessages.push({
				role: MessageRole.ASSISTANT,
				content: assistantResponse.content,
				tool_calls: assistantResponse.toolCalls,
			});

			// Выполняем каждый tool call
			for (const toolCall of assistantResponse.toolCalls) {
				const toolResult = await this.executeToolCall(toolCall, offerRequestId, accountId);

				// Добавляем результат tool call в историю
				chatMessages.push({
					role: 'tool',
					content: JSON.stringify(toolResult),
					tool_call_id: toolCall.id,
					tool_calls: undefined,
				});
			}

			// Запрашиваем следующий ответ от ChatGPT
			assistantResponse = await this.chatGptService.sendMessageWithTools(
				chatMessages,
				tools,
				{
					model: 'gpt-4o-mini',
					temperature: 0.2,
				},
			);

			maxIterations--;
		}

		if (maxIterations === 0) {
			this.logger.warn('Max tool call iterations reached');
		}

		const finalResponse =
			assistantResponse.content || 'Не удалось получить ответ от ассистента';

		// Сохраняем финальный ответ ассистента в БД
		const assistantMessageEntity = await this.offerRequestService.addMessage({
			offerRequestId,
			role: MessageRole.ASSISTANT,
			content: finalResponse,
		});

		// Публикуем событие для подписчиков (если PubSub доступен)
		if (this.pubSub) {
			const messagePayload = {
				id: assistantMessageEntity.id,
				offerRequestId: assistantMessageEntity.offerRequest.id,
				role: assistantMessageEntity.role,
				content: assistantMessageEntity.content,
				attachmentType: assistantMessageEntity.attachmentType,
				attachmentUrl: assistantMessageEntity.attachmentUrl,
				dateCreate: assistantMessageEntity.dateCreate,
			};

			// Публикуем в старую подписку для обратной совместимости
			await this.pubSub.publish('offerRequestMessageAdded', {
				offerRequestMessageAdded: messagePayload,
			});

			// Публикуем в объединенную подписку
			await this.pubSub.publish('offerRequestEvent', {
				offerRequestEvent: {
					type: 'message',
					offerRequestId: assistantMessageEntity.offerRequest.id,
					message: messagePayload,
				},
			});
		}

		this.logger.log(
			`Processed message for offer request ${offerRequestId}: ${finalResponse.substring(0, 100)}...`,
		);

		return finalResponse;
	}

	/**
	 * Выполнение tool call от GPT
	 */
	private async executeToolCall(
		toolCall: ChatGptToolCall,
		offerRequestId: number,
		accountId: number,
	): Promise<any> {
		const functionName = toolCall.function.name;
		const args = JSON.parse(toolCall.function.arguments);

		this.logger.debug(`Executing tool: ${functionName} with args: ${JSON.stringify(args)}`);

		try {
			switch (functionName) {
				case 'searchProduct':
					return await this.toolSearchProduct(args.query, args.brand, accountId);

				case 'addProduct':
					return await this.toolAddProduct(
						offerRequestId,
						args.productId,
						args.hitId,
						args.quantity,
					);

				case 'removeProduct':
					return await this.toolRemoveProduct(args.itemId);

				case 'addToBasket':
					return await this.toolAddToBasket(
						offerRequestId,
						args.offerId,
						args.quantity,
						args.hitId,
						accountId,
					);

				case 'getOfferRequestItems':
					return await this.toolGetOfferRequestItems(offerRequestId);

				case 'updateOfferRequestItem':
					return await this.toolUpdateOfferRequestItem(
						args.itemId,
						args.quantity,
						args.order,
					);

				default:
					this.logger.warn(`Unknown tool: ${functionName}`);
					return { success: false, error: `Unknown tool: ${functionName}` };
			}
		} catch (error) {
			this.logger.error(`Tool execution failed: ${error.message}`);
			return { success: false, error: error.message };
		}
	}

	/**
	 * Tool: Поиск товаров
	 * Использует ProductService.searchProducts для правильного поиска с учетом stockTypes и других параметров
	 */
	private async toolSearchProduct(
		query: string,
		brand: string | undefined,
		accountId: number,
	): Promise<any> {
		try {
			// Получаем account для определения departmentId
			const account = await this.em.findOne(AccountEntity, accountId, {
				populate: ['clientAccount.client.department'],
			});
			if (!account) {
				return { success: false, error: 'Account not found' };
			}

			// Получаем departmentId из branch (Reference.id работает без populate)
			const departmentId = account.client.department?.id;
			if (!departmentId) {
				return { success: false, error: 'Account department not found' };
			}

			// Используем ProductService для поиска товаров
			const results = await this.productService.searchProducts(
				departmentId,
				query,
				accountId,
				brand,
				0,
			);

			// Преобразуем результаты в формат для GPT tool
			const products = results.map(r => ({
				productId: r.id,
				hitId: r.hitId,
				oem: r.oem,
				brand: r.brand,
				name: r.name,
				stockType: r.stockType || null,
				total: r.total,
			}));

			return {
				success: true,
				products: products,
			};
		} catch (error) {
			this.logger.error(`Tool searchProduct failed: ${error.message}`, error.stack);
			return { success: false, error: error.message, products: [] };
		}
	}

	/**
	 * Tool: Добавить товар в проценку
	 */
	private async toolAddProduct(
		offerRequestId: number,
		productId: number,
		hitId: number,
		quantity: number,
	): Promise<any> {
		try {
			const item = await this.offerRequestService.addItem({
				offerRequestId,
				productId,
				hitId,
				quantity,
			});

			await this.em.populate(item, ['product', 'product.brand', 'hit', 'offerRequest']);

			// Публикуем событие для подписчиков (если PubSub доступен)
			if (this.pubSub) {
				// Используем mapper для преобразования в Output формат
				const output = {
					id: item.id,
					offerRequestId: item.offerRequest.id,
					productId: item.product.id,
					hitId:
						typeof item.hit.id === 'string'
							? parseInt(item.hit.id, 10)
							: Number(item.hit.id),
					quantity: item.quantity,
					order: item.order,
					dateCreate: item.dateCreate,
				};

				const itemChangedPayload = {
					...output,
					action: 'added' as const,
					offerRequestId,
				};

				// Публикуем в старую подписку для обратной совместимости
				await this.pubSub.publish('offerRequestItemChanged', {
					offerRequestItemChanged: itemChangedPayload,
				});

				// Публикуем в объединенную подписку
				await this.pubSub.publish('offerRequestEvent', {
					offerRequestEvent: {
						type: 'item',
						offerRequestId,
						item: itemChangedPayload,
					},
				});

				this.logger.log(`Published item added event for item ${item.id} from tool`);
			}

			return {
				success: true,
				itemId: item.id,
				product: {
					id: item.product.id,
					oem: item.product.oem,
					brand: item.product.brand?.code || '',
					name: item.product.name,
				},
				quantity: item.quantity,
			};
		} catch (error) {
			return { success: false, error: error.message };
		}
	}

	/**
	 * Tool: Удалить товар из проценки
	 */
	private async toolRemoveProduct(itemId: number): Promise<any> {
		try {
			// Получаем item перед удалением для публикации события
			const item = await this.offerRequestItemRepo.findOne(itemId, {
				populate: ['offerRequest'],
			});

			const success = await this.offerRequestService.removeItem(itemId);

			// Публикуем событие для подписчиков (если PubSub доступен)
			if (success && item && this.pubSub) {
				const itemChangedPayload = {
					id: itemId,
					action: 'removed' as const,
					offerRequestId: item.offerRequest.id,
				};

				// Публикуем в старую подписку для обратной совместимости
				await this.pubSub.publish('offerRequestItemChanged', {
					offerRequestItemChanged: itemChangedPayload,
				});

				// Публикуем в объединенную подписку
				await this.pubSub.publish('offerRequestEvent', {
					offerRequestEvent: {
						type: 'item',
						offerRequestId: item.offerRequest.id,
						item: itemChangedPayload,
					},
				});

				this.logger.log(`Published item removed event for item ${itemId} from tool`);
			}

			return { success, message: success ? 'Товар удален' : 'Товар не найден' };
		} catch (error) {
			return { success: false, error: error.message };
		}
	}

	/**
	 * Tool: Добавить в корзину
	 */
	private async toolAddToBasket(
		offerRequestId: number,
		offerId: number,
		quantity: number,
		hitId: number,
		accountId: number,
	): Promise<any> {
		try {
			// Получаем проценку с корзиной
			const offerRequest = await this.offerRequestService.getById(offerRequestId);
			if (!offerRequest) {
				return { success: false, error: 'Offer request not found' };
			}

			// Получаем offer
			const offer = await this.em.findOneOrFail(OfferEntity, offerId);
			const hit = await this.em.findOneOrFail(HitEntity, hitId);
			const account = await this.em.findOneOrFail(AccountEntity, accountId);

			// Создаем item в корзине
			const item = this.em.create(ItemEntity, {
				offer,
				account,
				basket: offerRequest.basket,
				hit,
				qty: quantity,
				price: Number(offer.price),
				avia: false,
			});

			await this.em.persistAndFlush(item);

			return {
				success: true,
				message: `Товар добавлен в корзину (количество: ${quantity})`,
				itemId: item.id,
			};
		} catch (error) {
			return { success: false, error: error.message };
		}
	}

	/**
	 * Tool: Получить все товары проценки
	 */
	private async toolGetOfferRequestItems(offerRequestId: number): Promise<any> {
		try {
			const items = await this.offerRequestService.getItems(offerRequestId);

			return {
				success: true,
				items: items.map(item => ({
					itemId: item.id,
					productId: item.product.id,
					oem: item.product.oem,
					brand: item.product.brand?.code || '',
					name: item.product.name || '',
					quantity: item.quantity,
					order: item.order,
				})),
			};
		} catch (error) {
			return { success: false, error: error.message };
		}
	}

	/**
	 * Tool: Обновить товар в проценке
	 */
	private async toolUpdateOfferRequestItem(
		itemId: number,
		quantity?: number,
		order?: number,
	): Promise<any> {
		try {
			const updateData: any = {};
			if (quantity !== undefined) {
				updateData.quantity = quantity;
			}
			if (order !== undefined) {
				updateData.order = order;
			}

			const item = await this.offerRequestService.updateItem(itemId, updateData);
			await this.em.populate(item, ['product', 'product.brand', 'hit', 'offerRequest']);

			// Публикуем событие для подписчиков (если PubSub доступен)
			if (this.pubSub) {
				// Используем mapper для преобразования в Output формат
				const output = {
					id: item.id,
					offerRequestId: item.offerRequest.id,
					productId: item.product.id,
					hitId:
						typeof item.hit.id === 'string'
							? parseInt(item.hit.id, 10)
							: Number(item.hit.id),
					quantity: item.quantity,
					order: item.order,
					dateCreate: item.dateCreate,
				};

				const itemChangedPayload = {
					...output,
					action: 'updated' as const,
					offerRequestId: item.offerRequest.id,
				};

				// Публикуем в старую подписку для обратной совместимости
				await this.pubSub.publish('offerRequestItemChanged', {
					offerRequestItemChanged: itemChangedPayload,
				});

				// Публикуем в объединенную подписку
				await this.pubSub.publish('offerRequestEvent', {
					offerRequestEvent: {
						type: 'item',
						offerRequestId: item.offerRequest.id,
						item: itemChangedPayload,
					},
				});

				this.logger.log(`Published item updated event for item ${itemId} from tool`);
			}

			return {
				success: true,
				itemId: item.id,
				product: {
					id: item.product.id,
					oem: item.product.oem,
					brand: item.product.brand?.code || '',
					name: item.product.name,
				},
				quantity: item.quantity,
				order: item.order,
			};
		} catch (error) {
			return { success: false, error: error.message };
		}
	}

	/**
	 * Конвертация истории сообщений в формат ChatGPT
	 */
	private convertMessagesToGPTFormat(messages: OfferRequestMessageEntity[]): ChatGptMessage[] {
		return messages.map(msg => ({
			role: msg.role as 'system' | 'user' | 'assistant' | 'tool',
			content: msg.content,
			tool_calls: undefined,
		}));
	}
}
