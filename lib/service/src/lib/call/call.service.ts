import { Injectable, Logger } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CallEntity } from './call.entity';
import { CallStatusEntity } from './call-status.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { parseProviderDate } from '../utils/date.utils';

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
	) {}

	/**
	 * Обрабатывает звонок от провайдера Мегафон
	 */
	async processMegafonCall(payload: any): Promise<CallEntity> {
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
		return call;
	}

	/**
	 * Обрабатывает звонок от Asterisk
	 */
	async processAsteriskCall(payload: any): Promise<CallEntity> {
		this.logger.debug(payload);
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
		if (parsedFilename && parsedFilename.type === 'in') {
			incoming = true;
		} else if (parsedFilename && parsedFilename.type === 'internal') {
			throw new Error('internal call, skip');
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
			phoneNumber = payload.dst ? this.formatPhoneNumber(payload.dst) : null;
		}

		// Определяем статус и путь к записи
		let statusId = null;
		let linkRecord = null;
		const rawDisposition = (payload.disposition ?? '').toString();
		const normalizedDisposition = rawDisposition.trim().toUpperCase().replace(/\s+/g, ' ');

		if (normalizedDisposition === 'ANSWERED') {
			statusId = 1; // успешный
			linkRecord = parsedFilename
				? `${parsedFilename.filename}/${payload.recordingfile}`
				: null;
		} else if (normalizedDisposition === 'BUSY') {
			statusId = 3; // занято
			linkRecord = null;
		} else if (normalizedDisposition === 'NO ANSWER' || normalizedDisposition === 'NOANSWER') {
			statusId = 2; // нет ответа
			linkRecord = null;
		} else {
			// Любые прочие неуспешные состояния (FAILED, CANCEL, CONGESTION, CHANUNAVAIL и т.п.)
			statusId = 2; // трактуем как "пропущенный/нет ответа"
			linkRecord = null;
		}

		const status = await this.callStatusRepo.findOneOrFail({ id: statusId });

		// Поиск пользователя по ext и провайдеру
		let user = null;
		if (ext) {
			user = await this.userExtRepo.findOne({ ext: ext.toString(), provider });
		}

		// Поиск клиента по номеру телефона
		const companyDepartment = phoneNumber ? await this.findClientByPhone(phoneNumber) : null;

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
		// Для успешного звонка — 200 и запись получена; для остальных — 400 и запись не получена
		if (statusId === 1) {
			call.statusCode = 200;
			call.recordFetched = true;
		} else {
			call.statusCode = 400;
			call.recordFetched = false;
		}
		if (companyDepartment) call.client = companyDepartment;
		call.linkRecord = linkRecord;
		call.params = payload.uniqueid;

		await this.em.persistAndFlush(call);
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

		// Поиск через аккаунты
		const account = await this.accountRepo.findOne({ phone: parseInt(phone) });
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
		// Вспомогательные функции для форматирования даты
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

		const baseDir = '/mnt/3data/callrecords/';
		const relativePathBd =
			'media/callrecords/' +
			formatYear(callDate) +
			'/' +
			formatMonth(callDate) +
			'/' +
			formatDay(callDate);
		const folderPath = baseDir + relativePathBd;

		// Создание директории
		const fs = require('fs');
		const path = require('path');
		const https = require('https');
		const util = require('node:util');
		const mkdir = util.promisify(fs.mkdir);

		if (!fs.existsSync(folderPath)) {
			await mkdir(folderPath, { recursive: true });
		}

		const filePath = path.join(folderPath, newFileName);
		const file = fs.createWriteStream(filePath);
		call.linkRecord = path.join(relativePathBd, newFileName);

		await new Promise((resolve, reject) => {
			const req = https.get(link, (response: any) => {
				response.pipe(file);

				file.on('finish', () => {
					file.close();
					resolve('completed');
				});
			});
			req.on('error', (err: any) => {
				reject(err);
			});
			req.end();
		});

		const currentInfo = await fs.statSync(filePath);
		if (currentInfo.size === 0) {
			throw new Error('File size = 0');
		}
	}
}
