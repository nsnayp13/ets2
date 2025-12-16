import { Injectable, Logger, Inject, Optional } from '@nestjs/common';
import { EntityManager } from '@mikro-orm/postgresql';
import { ChatGptService } from '../chatgpt/chatgpt.service';
import { FileStorageService } from '../file-storage/file-storage.service';
import { OfferRequestService } from './offer-request.service';
import { ChatGptMessage, ChatGptTool, ChatGptToolCall } from '../chatgpt/chatgpt.interface';
import { OfferRequestMessageEntity } from './offer-request-message.entity';
import { MessageRole, AttachmentType } from './offer-request.types';
import { ProductEntity } from '../product/product.entity';
import { HitEntity } from '../hit/hit.entity';
import { AccountEntity } from '../account/account.entity';
import { ItemEntity } from '../item/item.entity';
import { OfferEntity } from '../offer/offer.entity';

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
		private readonly em: EntityManager,
		@Optional() @Inject(PUB_SUB) private readonly pubSub?: any,
	) {}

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
						'Добавить товар в список проценки. Требуется productId и hitId из результата searchProduct.',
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
					description: 'Удалить товар из списка проценки по ID товара в проценке.',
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
						'Добавить товар в корзину проценки. Требуется offerId из предложений товара.',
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
		];
	}

	/**
	 * Обработка сообщения пользователя (текст/аудио/фото)
	 *
	 * @param input - Входные данные
	 * @returns Ответ ассистента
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
			await this.pubSub.publish('offerRequestMessageAdded', {
				offerRequestMessageAdded: {
					id: userMessageEntity.id,
					offerRequestId: userMessageEntity.offerRequest.id,
					role: userMessageEntity.role,
					content: userMessageEntity.content,
					attachmentType: userMessageEntity.attachmentType,
					attachmentUrl: userMessageEntity.attachmentUrl,
					dateCreate: userMessageEntity.dateCreate,
				},
			});
		}

		// Получаем историю сообщений
		const messages = await this.offerRequestService.getMessages(offerRequestId, 20); // Последние 20 сообщений
		const chatMessages = this.convertMessagesToGPTFormat(messages);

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
			await this.pubSub.publish('offerRequestMessageAdded', {
				offerRequestMessageAdded: {
					id: assistantMessageEntity.id,
					offerRequestId: assistantMessageEntity.offerRequest.id,
					role: assistantMessageEntity.role,
					content: assistantMessageEntity.content,
					attachmentType: assistantMessageEntity.attachmentType,
					attachmentUrl: assistantMessageEntity.attachmentUrl,
					dateCreate: assistantMessageEntity.dateCreate,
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
	 */
	private async toolSearchProduct(
		query: string,
		brand: string | undefined,
		accountId: number,
	): Promise<any> {
		// Упрощенный поиск по товарам
		// В реальности здесь нужно вызвать ProductCalculatedResolver.productSearch
		// Но для простоты делаем прямой запрос к БД

		const qb = this.em
			.createQueryBuilder(ProductEntity, 'p')
			.select(['p.id', 'p.oem', 'p.name', 'b.code as brand'])
			.leftJoin('p.brand', 'b')
			.where({ oem: { $ilike: `%${query}%` } });

		if (brand) {
			qb.andWhere({ 'b.code': { $ilike: `%${brand}%` } });
		}

		qb.limit(20);

		const products = await qb.execute();

		// Создаем Hit для поиска
		const account = await this.em.findOneOrFail(AccountEntity, accountId);
		const hit = this.em.create(HitEntity, {
			account,
			text: query,
			dateCreate: new Date(),
			type: 0,
			product: null,
			user: null,
			inStock: false,
			qtyBestOffer: null,
			priceBestOffer: null,
		});
		await this.em.persistAndFlush(hit);

		return {
			success: true,
			products: products.map(p => ({
				productId: p.id,
				hitId: hit.id,
				oem: p.oem,
				brand: p.brand || '',
				name: p.name || '',
			})),
		};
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

			await this.em.populate(item, ['product', 'product.brand']);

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
			const success = await this.offerRequestService.removeItem(itemId);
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
