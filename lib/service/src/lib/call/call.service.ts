import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CallEntity } from './call.entity';
import { CallStatusEntity } from './call-status.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { UserEntity } from '../user/user.entity';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { parseProviderDate } from '../utils/date.utils';
import * as https from 'https';
import * as fs from 'fs';
import * as path from 'path';
import { HttpService } from '@nestjs/axios';
import { CallRepository } from './call.repository';
import { WinterraAIService } from '../winterra-ai/winterra-ai.service';

/**
 * Call Service
 *
 * @description Оркестратор бизнес-логики для Call.
 * Использует Repository для запросов к БД.
 * НЕ знает о GraphQL (Input/Output типах).
 * Работает ТОЛЬКО с Entity и Types из lib/service.
 */
@Injectable()
export class CallService {
	private logger = new Logger(CallService.name);

	constructor(
		private readonly em: EntityManager,
		@InjectRepository(CallStatusEntity)
		private callStatusRepo: EntityRepository<CallStatusEntity>,
		@InjectRepository(CallProviderEntity)
		private callProviderRepo: EntityRepository<CallProviderEntity>,
		@InjectRepository(UserExtEntity) private userExtRepo: EntityRepository<UserExtEntity>,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private httpService: HttpService,
		private readonly callRepo: CallRepository,
		private readonly winterraAIService?: WinterraAIService,
	) {}

	/**
	 * Обрабатывает звонок от провайдера Мегафон
	 */
	async processMegafonCall(payload: any): Promise<CallEntity> {
		console.log('=== CallService: processMegafonCall STARTED ===');
		this.logger.log('=== CallService: processMegafonCall STARTED ===');
		this.logger.debug('Megafon payload:', payload);
		enum STATUS {
			Success = 'success',
			Missed = 'missed',
			Busy = 'busy',
			NotAvailable = 'notavailable',
			NotAllowed = 'notallowed',
			Cancel = 'cancel',
			NotFound = 'notfound',
		}

		const callDate = new Date(parseProviderDate(payload.start).getTime());
		const providerId = 5;

		// Определяем пользователя по telnum через phonesLinked (только активные пользователи)
		let userEntity: UserEntity | null = null;
		if (payload.telnum) {
			const telnumDigits = String(payload.telnum).replace(/\D/g, '');
			const telnumNumeric = telnumDigits ? Number(telnumDigits) : NaN;
			if (!Number.isNaN(telnumNumeric)) {
				userEntity = await this.em.getRepository(UserEntity).findOne({
					phonesLinked: { $contains: [telnumNumeric] } as unknown as number[],
					active: true,
				});
			}
		}

		const status = await this.callStatusRepo.findOneOrFail({ status: payload.status });

		const companyDepartment = await this.findClientByPhone(payload.phone);

		const existCall = await this.callRepo.findOne({
			dateCreate: callDate,
			phoneNumber: payload.phone,
			ext: payload.ext,
		});

		if (existCall) return existCall;

		const call = new CallEntity();
		call.ext = payload.ext;
		call.dc = callDate;
		call.dateCreate = callDate;
		call.duration = payload.duration;
		call.phoneNumber = payload.phone;
		call.phoneEts = payload.telnum;
		call.incoming = payload.type === 'in';
		call.providerId = providerId;
		if (userEntity) call.user = userEntity;
		call.status = status.id;
		call.recordFetched = false;
		if (companyDepartment) call.client = companyDepartment;

		// Маппинг статусов Мегафон к statusCode для Bitrix24
		const statusLower = status.status?.toLowerCase();
		if (statusLower === STATUS.Success) {
			// Успешный звонок
			call.statusCode = 200;
			call.recordFetched = true;
			if (payload.link) {
				await this.downloadCallRecord(payload.link, call, callDate);
			}
		} else if (statusLower === STATUS.Busy) {
			// Занято
			call.statusCode = 486;
		} else if (statusLower === STATUS.Missed) {
			// Пропущенный
			call.statusCode = 304;
		} else if (
			statusLower === STATUS.NotAvailable ||
			statusLower === STATUS.NotAllowed ||
			statusLower === STATUS.Cancel ||
			statusLower === STATUS.NotFound
		) {
			// Отклонено
			call.statusCode = 603;
		} else {
			// Неизвестный статус - используем дефолт
			call.statusCode = 400;
		}

		await this.em.persistAndFlush(call);

		// ОТКЛЮЧЕНО: Отправка webhook временно отключена
		// Отправляем webhook с информацией о звонке только если длительность от 15 до 300 секунд
		// if (call.linkRecord && call.phoneNumber && this.shouldSendWebhook(call.duration)) {
		// 	await this.sendCallWebhook(call.id, call.linkRecord, call.phoneNumber, call.user?.id);
		// }

		// ОТКЛЮЧЕНО: Отправка звонков в WinterraAI временно отключена
		// if (call.linkRecord && call.phoneNumber && this.shouldSendToWinterraAI(call.duration)) {
		// 	await this.sendCallToWinterraAI(call);
		// }

		console.log('=== CallService: processMegafonCall COMPLETED ===');
		this.logger.log('=== CallService: processMegafonCall COMPLETED ===');
		return call;
	}

	/**
	 * Обрабатывает звонок от Asterisk
	 */
	async processAsteriskCall(payload: any): Promise<CallEntity> {
		console.log('=== CallService: processAsteriskCall STARTED ===');
		this.logger.log('=== CallService: processAsteriskCall STARTED ===');
		this.logger.debug('Asterisk payload:', payload);
		// Парсим имя файла записи, если есть
		let parsedFilename = null;
		if (payload.recordingfile) {
			this.logger.debug(`Parsing recordingfile: ${payload.recordingfile}`);
			// Если recordingfile уже является полным путем (начинается с media/), используем его напрямую
			if (payload.recordingfile.startsWith('media/')) {
				parsedFilename = {
					type: 'direct',
					filename: null,
					fullPath: payload.recordingfile,
				};
				this.logger.debug(`Using full path: ${parsedFilename.fullPath}`);
			} else {
				// Старый формат: парсим имя файла типа in-20250120-101530-79123456789.wav
				const filenameParts = payload.recordingfile.split('-');
				if (filenameParts.length >= 4) {
					const fyear = filenameParts[3].substr(0, 4);
					const fmonth = filenameParts[3].substr(4, 2);
					const fday = filenameParts[3].substr(6, 2);
					parsedFilename = {
						type: filenameParts[0],
						filename: `${fyear}/${fmonth}/${fday}`,
					};
					this.logger.debug(`Parsed filename: ${parsedFilename.filename}`);
				} else {
					this.logger.debug(
						`Could not parse recordingfile format: ${payload.recordingfile}`,
					);
				}
			}
		}

		// Получаем провайдера (id = 3)
		const provider = await this.callProviderRepo.findOneOrFail(3);

		let ext = null;
		let phoneNumber = null;
		let incoming = false;

		// Определяем входящий/исходящий
		const isInternal = parsedFilename && parsedFilename.type === 'internal';
		if (parsedFilename && parsedFilename.type === 'in') {
			incoming = true;
		} else {
			incoming = false;
		}

		// Определяем ext и phoneNumber
		if (incoming) {
			const match = /\/([0-9]{3})/m.exec(payload.dstchannel || '');
			ext = match ? match[1] : null;
			phoneNumber = payload.src && payload.src[0] === '7' ? payload.src : '7' + payload.src;
		} else {
			ext = payload.cnum;
			if (isInternal) {
				phoneNumber = payload.dst ?? null;
			} else {
				phoneNumber = payload.dst ? this.formatPhoneNumber(payload.dst) : null;
			}
		}

		// Нормализуем ext: преобразуем строку в число или null, если пустая строка
		if (ext !== null && ext !== undefined) {
			if (typeof ext === 'string') {
				ext = ext.trim() === '' ? null : Number(ext);
			}
			// Если после преобразования получили NaN, устанавливаем null
			if (isNaN(ext as number)) {
				ext = null;
			}
		}

		// Определяем статус и путь к записи
		let statusId = null;
		let linkRecord = null;
		if (payload.disposition === 'ANSWERED') {
			statusId = 1;

			if (parsedFilename) {
				if (parsedFilename.fullPath) {
					// Если это уже полный путь, используем его
					linkRecord = parsedFilename.fullPath;
					this.logger.debug(`Using full path for linkRecord: ${linkRecord}`);
				} else {
					// Старый формат: собираем путь из parsedFilename
					linkRecord = `${parsedFilename.filename}/${payload.recordingfile}`;
					this.logger.debug(`Using parsed path for linkRecord: ${linkRecord}`);
				}
			} else {
				linkRecord = null;
				this.logger.debug('No parsedFilename, linkRecord will be null');
			}
		} else if (payload.disposition === 'BUSY') {
			statusId = 3;
			linkRecord = null;
		} else if (payload.disposition === 'NO ANSWER') {
			statusId = 2;
			linkRecord = null;
		}

		const status = await this.callStatusRepo.findOneOrFail({ id: statusId });

		// Поиск пользователя по ext и провайдеру
		let user = null;
		if (ext) {
			user = await this.userExtRepo.findOne({ ext: ext.toString(), provider });
		}

		// Поиск клиента по номеру телефона (для internal не требуется)
		const companyDepartment =
			!isInternal && phoneNumber ? await this.findClientByPhone(phoneNumber) : null;

		// Проверка на существующий звонок (по uniqueid)
		const existCall = await this.callRepo.findOne({
			params: payload.uniqueid,
		});
		if (existCall) return existCall;

		const call = new CallEntity();
		call.ext = ext;
		const callDate = new Date(payload.calldate);
		call.dc = callDate;
		call.dateCreate = callDate;
		call.duration = statusId === 1 ? Number(payload.duration) : 0;
		call.phoneNumber = phoneNumber;
		call.incoming = incoming;
		call.providerId = 3;
		if (user) call.user = user.user;
		call.status = status.id;
		// Маппинг статусов Asterisk к statusCode для Bitrix24
		if (payload.disposition === 'ANSWERED') {
			// Успешный звонок
			call.statusCode = 200;
			call.recordFetched = true;
		} else if (payload.disposition === 'BUSY') {
			// Занято
			call.statusCode = 486;
			call.recordFetched = false;
		} else if (payload.disposition === 'NO ANSWER') {
			// Пропущенный
			call.statusCode = 304;
			call.recordFetched = false;
		} else if (
			payload.disposition === 'FAILED' ||
			payload.disposition === 'CONGESTION' ||
			payload.disposition === 'CHANUNAVAIL' ||
			payload.disposition === 'CANCEL'
		) {
			// Отклонено
			call.statusCode = 603;
			call.recordFetched = false;
		} else {
			// Неизвестный статус - используем дефолт
			call.statusCode = 200;
			call.recordFetched = true;
		}
		if (companyDepartment) call.client = companyDepartment;
		call.linkRecord = linkRecord;
		call.params = payload.uniqueid;

		this.logger.debug(
			`Before persist: linkRecord=${linkRecord}, phoneNumber=${call.phoneNumber}, duration=${call.duration}`,
		);

		await this.em.persistAndFlush(call);

		this.logger.debug(
			`After persist: linkRecord=${call.linkRecord}, phoneNumber=${call.phoneNumber}, duration=${call.duration}`,
		);

		// ОТКЛЮЧЕНО: Отправка webhook временно отключена
		// Отправляем webhook с информацией о звонке только если длительность от 15 до 300 секунд
		// if (call.linkRecord && call.phoneNumber && this.shouldSendWebhook(call.duration)) {
		// 	await this.sendCallWebhook(call.id, call.linkRecord, call.phoneNumber, call.user?.id);
		// }

		// ОТКЛЮЧЕНО: Отправка звонков в WinterraAI временно отключена
		// if (call.linkRecord && call.phoneNumber && this.shouldSendToWinterraAI(call.duration)) {
		// 	await this.sendCallToWinterraAI(call);
		// }

		console.log('=== CallService: processAsteriskCall COMPLETED ===');
		this.logger.log('=== CallService: processAsteriskCall COMPLETED ===');
		return call;
	}

	/**
	 * Форматирует номер телефона
	 */
	formatPhoneNumber(str: string): string {
		if (!str) return str;

		// Удаляем все нецифровые символы
		const cleaned = str.replace(/\D/g, '');

		// Обрабатываем номера в формате 8...
		if (cleaned.startsWith('8') && cleaned.length === 11) {
			return '7' + cleaned.slice(1);
		}

		// Обрабатываем номера без кода страны
		if (cleaned.length === 10) {
			return '7' + cleaned;
		}

		// Для номеров, которые уже в международном формате
		if (cleaned.startsWith('7') && cleaned.length === 11) {
			return cleaned;
		}

		// Для других случаев (например, номера с кодом другой страны)
		return cleaned;
	}

	/**
	 * Ищет клиента по номеру телефона
	 * Приоритет: сначала контактные лица, затем аккаунты
	 */
	private async findClientByPhone(phone: string): Promise<ClientEntity | null> {
		// 1. Поиск через контактные лица (Contact person) - приоритет
		const contactPhone = await this.em.findOne(
			ContactPhoneEntity,
			{ phoneNumber: phone },
			{ populate: ['contact', 'contact.clientContact', 'contact.clientContact.client'] },
		);

		if (contactPhone?.contact?.clientContact?.client) {
			return contactPhone.contact.clientContact.client;
		}

		// 2. Поиск через аккаунты (Accounts) - если не нашли в контактах
		const account = await this.accountRepo.findOne(
			{ phone },
			{ populate: ['clientAccount.client'] },
		);
		if (account?.client) {
			return account.client;
		}

		return null;
	}

	/**
	 * Скачивает запись звонка
	 */
	private async downloadCallRecord(
		link: string,
		call: CallEntity,
		callDate: Date,
	): Promise<void> {
		// Формируем имя файла и локальный путь в nas/backup/callrecords
		const padZero = (num: number): string => num.toString().padStart(2, '0');
		const formatHour = (date: Date): string => padZero(date.getHours());
		const formatMinute = (date: Date): string => padZero(date.getMinutes());
		const formatSecond = (date: Date): string => padZero(date.getSeconds());
		const formatYear = (date: Date): string => date.getFullYear().toString();
		const formatMonth = (date: Date): string => padZero(date.getMonth() + 1);
		const formatDay = (date: Date): string => padZero(date.getDate());

		const newFileName =
			formatHour(callDate) +
			formatMinute(callDate) +
			formatSecond(callDate) +
			'_' +
			call.ext +
			'_' +
			call.phoneNumber +
			'.mp3';

		const relativePathBd =
			'media/callrecords/' +
			formatYear(callDate) +
			'/' +
			formatMonth(callDate) +
			'/' +
			formatDay(callDate);

		const saveDir = path.resolve(
			process.cwd(),
			'nas',
			'media',
			'callrecords',
			formatYear(callDate),
			formatMonth(callDate),
			formatDay(callDate),
		);
		const savePath = path.resolve(saveDir, newFileName);

		await fs.promises.mkdir(saveDir, { recursive: true });

		// Качаем по HTTPS и сохраняем на диск
		await new Promise<void>((resolve, reject) => {
			https
				.get(link, response => {
					const fileStream = fs.createWriteStream(savePath);
					response.pipe(fileStream);
					fileStream.on('finish', () => fileStream.close(() => resolve()));
					fileStream.on('error', err => reject(err));
				})
				.on('error', err => reject(err));
		});

		// Проверяем, что файл не пустой
		const stats = await fs.promises.stat(savePath);
		if (!stats.size || stats.size === 0) {
			throw new Error('File size = 0');
		}

		// В БД сохраняем относительную часть пути от корня nas
		call.linkRecord = `${relativePathBd}/${newFileName}`;
	}

	/**
	 * Проверяет, подходит ли звонок для отправки webhook по длительности (15-300 секунд)
	 */
	private shouldSendWebhook(duration?: number): boolean {
		if (!duration) {
			this.logger.debug(`Webhook skipped: no duration`);
			return false;
		}

		const shouldSend = duration >= 15 && duration <= 300;
		if (!shouldSend) {
			this.logger.debug(`Webhook skipped: duration ${duration}s is outside range 15-300s`);
		} else {
			this.logger.debug(`Webhook approved: duration ${duration}s is within range 15-300s`);
		}

		return shouldSend;
	}

	/**
	 * Проверяет, подходит ли звонок для отправки в WinterraAI по длительности (минимум 15 секунд, без максимума)
	 */
	private shouldSendToWinterraAI(duration?: number): boolean {
		if (!duration) {
			this.logger.debug(`WinterraAI skipped: no duration`);
			return false;
		}

		const shouldSend = duration >= 15;
		if (!shouldSend) {
			this.logger.debug(`WinterraAI skipped: duration ${duration}s is less than 15s`);
		} else {
			this.logger.debug(`WinterraAI approved: duration ${duration}s is >= 15s`);
		}

		return shouldSend;
	}

	/**
	 * Отправляет webhook с информацией о звонке
	 */
	private async sendCallWebhook(
		callId: string | number,
		link: string,
		phoneNumber?: string,
		userId?: number,
	): Promise<void> {
		const webhookUrl = 'https://ns.etsgroup.ru/webhook/34228da0-42c2-42df-b4c6-398d7b7b39e6';

		let userInfo = null;
		if (userId) {
			// Получаем информацию о пользователе
			const user = await this.em.findOne(UserEntity, { id: userId });
			if (user) {
				userInfo = {
					userId: user.id,
					name: user.name || null,
					lastName: user.lastName || null,
				};
			}
		}

		const payload = {
			id: callId,
			link: link,
			phoneNumber: phoneNumber || null,
			...userInfo,
		};

		console.log(`Webhook payload:`, payload);

		try {
			const response = await this.httpService.post(webhookUrl, payload).toPromise();
			this.logger.log(
				`Webhook sent successfully for call ${callId}. Response status: ${response?.status}`,
			);
			console.log('webhook response data:', response?.data);
		} catch (error) {
			console.log('=== CallService: sendCallWebhook ERROR ===', error);
		}
	}

	/**
	 * Отправляет звонок на транскрибацию в WinterraAI
	 */
	private async sendCallToWinterraAI(call: CallEntity): Promise<void> {
		if (!this.winterraAIService) {
			this.logger.debug('WinterraAIService не настроен, пропускаем транскрибацию');
			return;
		}

		try {
			await this.em.populate(call, ['client', 'client.company', 'user']);

			// Проверяем, является ли это первым звонком на данный номер
			// Звонок уже сохранен в БД (persistAndFlush выполнен до вызова этого метода),
			// поэтому используем ID для исключения текущего звонка
			// Также используем dateCreate для дополнительной надежности
			let isFirstCall = false;
			if (call.phoneNumber && call.id) {
				const whereCondition: any = {
					phoneNumber: call.phoneNumber,
					id: { $ne: call.id },
				};

				// Дополнительно фильтруем по времени для надежности
				if (call.dc) {
					whereCondition.dateCreate = { $lt: call.dc };
				}

				const previousCallsCount = await this.em
					.getRepository(CallEntity)
					.count(whereCondition);
				isFirstCall = previousCallsCount === 0;
			}

			const audioUrl = this.winterraAIService.buildAudioUrl(call.linkRecord, call.providerId);
			const webhookUrl = this.winterraAIService.getWebhookUrl();

			this.logger.debug(`Отправка звонка ${call.id} в WinterraAI:`, {
				linkRecord: call.linkRecord,
				audioUrl: audioUrl,
				webhookUrl: webhookUrl,
				isFirstCall,
			});

			const request = {
				external_call_id: call.id.toString(),
				audio_url: audioUrl,
				task_type: 'transcription' as const,
				language: 'ru',
				call_date: call.dc?.toISOString(),
				call_direction: call.incoming ? ('incoming' as const) : ('outgoing' as const),
				call_duration: call.duration || undefined,
				phone_number: call.phoneNumber || undefined,
				company_id: call.client?.company?.id || undefined,
				manager_id: call.user?.id || undefined,
				webhook_url: webhookUrl,
				metadata: {
					call_id: call.id,
					ext: call.ext,
					provider_id: call.providerId,
					status: call.status,
					is_first_call: call.phoneNumber ? isFirstCall : undefined,
					...(call.client
						? {
								company: {
									id: call.client.company.id,
									name: call.client.company.name || undefined,
								},
								client_id: call.client.id,
								client_created_at: call.client.createdAt?.toISOString(),
							}
						: {}),
					...(call.user
						? {
								user: {
									id: call.user.id,
									name: call.user.name,
									lastName: call.user.lastName,
								},
							}
						: {}),
				},
			};

			const result = await this.winterraAIService.createTask(request);
			call.winterraTaskId = result.task_id;
			await this.em.persistAndFlush(call);

			this.logger.log(
				`Звонок ${call.id} отправлен на транскрибацию WinterraAI. Task ID: ${result.task_id}, isFirstCall: ${isFirstCall}`,
			);
		} catch (error) {
			this.logger.error(
				`Ошибка отправки звонка ${call.id} на транскрибацию WinterraAI:`,
				error,
			);
			// Не прерываем процесс создания звонка при ошибке
		}
	}

	/**
	 * Факт KPI «звонки новым клиентам» (число **клиентов**, не звонков):
	 * уникальные `company_department`, у которых `created_at` попадает в `clientCreatedPeriod`,
	 * и за `callPeriod` есть звонок того же менеджера (`calls.user_id` = `company_department.responsible_id`),
	 * с привязкой к карточке, `duration > minDurationGtSec`, дата звонка по `dc` или `date_create`
	 * (как в `CallRepository.filter` и `callsCurrentBaseFactCountByUserId`).
	 */
	async countPortfolioNewClientsWithQualifyingCallsByUserId(
		userIds: number[],
		callPeriod: [Date, Date],
		clientCreatedPeriod: [Date, Date],
		minDurationGtSec = 30,
	): Promise<Map<number, number>> {
		if (userIds.length === 0) {
			return new Map();
		}
		const [callFrom, callTo] = callPeriod;
		const [createdFrom, createdTo] = clientCreatedPeriod;
		const placeholders = userIds.map(() => '?').join(', ');
		const sql = `
			select c.user_id::int as user_id,
				count(distinct c.company_department_id)::int as cnt
			from cstmr.calls c
			inner join cstmr.company_department cd
				on cd.id = c.company_department_id
				and cd.responsible_id = c.user_id
			where c.user_id in (${placeholders})
				and c.company_department_id is not null
				and c.duration is not null
				and c.duration > ?
				and (
					(c.dc is not null and c.dc >= ? and c.dc <= ?)
					or (c.date_create is not null and c.date_create >= ? and c.date_create <= ?)
				)
				and cd.created_at >= ? and cd.created_at <= ?
			group by c.user_id`;
		const params = [
			...userIds,
			minDurationGtSec,
			callFrom,
			callTo,
			callFrom,
			callTo,
			createdFrom,
			createdTo,
		];
		const raw = await this.em.getConnection().execute(sql, params);
		const rows = Array.isArray(raw) ? raw : [];
		const m = new Map<number, number>();
		for (const row of rows as { user_id?: number; cnt?: number | string }[]) {
			const uid = Number(row.user_id);
			const cnt = Number(row.cnt ?? 0);
			if (Number.isFinite(uid)) {
				m.set(uid, Number.isFinite(cnt) ? cnt : 0);
			}
		}
		return m;
	}
}
