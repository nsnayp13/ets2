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

@Injectable()
export class CallService {
	private logger = new Logger(CallService.name);

	constructor(
		private readonly em: EntityManager,
		@InjectRepository(CallEntity) private callRepo: EntityRepository<CallEntity>,
		@InjectRepository(CallStatusEntity)
		private callStatusRepo: EntityRepository<CallStatusEntity>,
		@InjectRepository(CallProviderEntity)
		private callProviderRepo: EntityRepository<CallProviderEntity>,
		@InjectRepository(UserExtEntity) private userExtRepo: EntityRepository<UserExtEntity>,
		@InjectRepository(ClientEntity) private clientRepo: EntityRepository<ClientEntity>,
		@InjectRepository(AccountEntity) private accountRepo: EntityRepository<AccountEntity>,
		private httpService: HttpService,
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
		const provider = await this.callProviderRepo.findOneOrFail(5);
		const user = await this.userExtRepo.findOne({ ext: payload.ext, provider });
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
		call.dateCreate = callDate;
		call.duration = payload.duration;
		call.phoneNumber = payload.phone;
		call.incoming = payload.type === 'in';
		call.providerId = providerId;
		if (user) call.user = user.user;
		call.status = status.id;
		call.statusCode = 400;
		call.recordFetched = false;
		if (companyDepartment) call.client = companyDepartment;

		// Если звонок успешный — скачиваем запись
		if (status.status?.toLowerCase() === STATUS.Success) {
			call.statusCode = 200;
			call.recordFetched = true;
			if (payload.link) {
				await this.downloadCallRecord(payload.link, call, callDate);
			}
		}

		await this.em.persistAndFlush(call);

		// Отправляем webhook с информацией о звонке только если длительность от 15 до 300 секунд
		if (call.linkRecord && call.phoneNumber && this.shouldSendWebhook(call.duration)) {
			await this.sendCallWebhook(call.id, call.linkRecord, call.phoneNumber, call.user?.id);
		}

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
			const filenameParts = payload.recordingfile.split('-');
			if (filenameParts.length >= 4) {
				const fyear = filenameParts[3].substr(0, 4);
				const fmonth = filenameParts[3].substr(4, 2);
				const fday = filenameParts[3].substr(6, 2);
				parsedFilename = {
					type: filenameParts[0],
					filename: `${fyear}/${fmonth}/${fday}`,
				};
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

		// Определяем статус и путь к записи
		let statusId = null;
		let linkRecord = null;
		if (payload.disposition === 'ANSWERED') {
			statusId = 1;

			linkRecord = parsedFilename
				? `${parsedFilename.filename}/${payload.recordingfile}`
				: null;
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
		call.dateCreate = new Date(payload.calldate);
		call.duration = statusId === 1 ? Number(payload.duration) : 0;
		call.phoneNumber = phoneNumber;
		call.incoming = incoming;
		call.providerId = 3;
		if (user) call.user = user.user;
		call.status = status.id;
		call.statusCode = 200;
		call.recordFetched = true;
		if (companyDepartment) call.client = companyDepartment;
		call.linkRecord = linkRecord;
		call.params = payload.uniqueid;

		await this.em.persistAndFlush(call);

		// Отправляем webhook с информацией о звонке только если длительность от 15 до 300 секунд
		if (call.linkRecord && call.phoneNumber && this.shouldSendWebhook(call.duration)) {
			await this.sendCallWebhook(call.id, call.linkRecord, call.phoneNumber, call.user?.id);
		}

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
	 */
	private async findClientByPhone(phone: string): Promise<ClientEntity | null> {
		// Поиск через контакты клиентов
		const clientContact = await this.em.findOne(ContactPhoneEntity, { phoneNumber: phone });
		if (clientContact) {
			return await this.clientRepo.findOne({
				clientContacts: { contact: { phones: { phoneNumber: phone } } },
			});
		}

		// Поиск через аккаунты (телефон хранится как строка 7XXXXXXXXXX)
		const account = await this.accountRepo.findOne({ phone });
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

		this.logger.log(`Starting webhook send for call ${callId} with link: ${link}`);
		this.logger.debug(`Webhook URL: ${webhookUrl}`);
		this.logger.debug(`Webhook payload:`, payload);

		try {
			const response = await this.httpService.post(webhookUrl, payload).toPromise();
			this.logger.log(
				`Webhook sent successfully for call ${callId}. Response status: ${response?.status}`,
			);
			this.logger.debug(`Webhook response data:`, response?.data);
		} catch (error) {
			this.logger.error(`Failed to send webhook for call ${callId}:`, error);
			if (error.response) {
				this.logger.error(`Webhook response status: ${error.response.status}`);
				this.logger.error(`Webhook response data:`, error.response.data);
			} else if (error.request) {
				this.logger.error(`Webhook request failed - no response received:`, error.request);
			} else {
				this.logger.error(`Webhook error:`, error.message);
			}
		}
	}
}
