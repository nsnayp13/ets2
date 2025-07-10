import { Injectable } from '@nestjs/common';
import { EntityManager, EntityRepository } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { CallEntity } from './call.entity';
import { CallStatusEntity } from './call-status.entity';
import { CallProviderEntity } from '../call-provider/call-provider.entity';
import { UserExtEntity } from '../user-ext/user-ext.entity';
import { ClientEntity } from '../entity/client.entity';
import { AccountEntity } from '../account/account.entity';
import { ContactPhoneEntity } from '../entity/contact-phone.entity';
import { removeTZ, parseProviderDate } from '../utils/date.utils';

@Injectable()
export class CallService {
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
	async processMegafonCall(payload: any): Promise<any> {
		enum STATUS {
			Success = 'success',
			Missed = 'missed',
			Busy = 'busy',
			NotAvailable = 'notavailable',
			NotAllowed = 'notallowed',
			Cancel = 'cancel',
			NotFound = 'notfound',
		}

		const callDate = new Date(removeTZ(parseProviderDate(payload.start)));

		const providerId = 5;
		const provider = await this.callProviderRepo.findOneOrFail(5);
		const user = await this.userExtRepo.findOne({ ext: payload.ext, provider });
		const status = await this.callStatusRepo.findOneOrFail({ status: payload.status });

		// Поиск клиента по номеру телефона
		const companyDepartment = await this.findClientByPhone(payload.phone);

		// Проверка на существующий звонок
		const existCall = await this.callRepo.findOne({
			dateCreate: callDate,
			phoneNumber: payload.phone,
			ext: payload.ext,
		});

		if (existCall) {
			return 'Call already exist';
		}

		// Создание нового звонка
		const call = new CallEntity();
		call.ext = payload.ext;
		call.dateCreate = callDate;
		call.duration = payload.duration;
		call.phoneNumber = payload.phone;
		call.incoming = payload.type === 'in';
		call.providerId = providerId;
		if (user) {
			call.user = user.user;
		}
		call.status = status.id;
		call.statusCode = 400;
		call.recordFetched = false;

		if (companyDepartment) {
			call.client = companyDepartment;
		}

		// Обработка успешного звонка
		if (status.status?.toLowerCase() === STATUS.Success) {
			call.statusCode = 200;
			call.recordFetched = true;

			// Здесь можно добавить логику для скачивания записи
			// await this.downloadCallRecord(payload.link, call, callDate);
		}

		await this.em.persistAndFlush(call);
		return call;
	}

	/**
	 * Форматирует номер телефона
	 */
	formatPhoneNumber(str: string): string {
		return str.charAt(0) === '8' ? '7' + str.slice(1) : str;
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
		if (account?.clients?.getItems().length > 0) {
			return account.clients.getItems()[0];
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
