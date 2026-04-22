import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { EntityManager, EntityRepository, raw } from '@mikro-orm/postgresql';
import { InjectRepository } from '@mikro-orm/nestjs';
import { ContractorEntity } from '../../entity/contractor.entity';
import { AddressEntity } from '../../entity/address.entity';
import { ContactPhoneEntity } from '../../entity/contact-phone.entity';
import { ContactEntity } from '../../entity/contact.entity';
import { RealizationEntity } from '../../realization/realization.entity';
import { RealizationService } from '../../realization/realization.service';
import {
	ContractorFilterInterface,
	ContractorSearchType,
	ContractorSearchResult,
} from '../contractor.interface';
import { ContractorRepository } from './contractor.repository';
import { DadataService } from '../../dadata/dadata.service';
import { ContractorCreateType, ContractorUpdateType } from './contractor.types';
import { Contractor1cService } from './contractor-1c.service';
import { ContractorTypeEntity } from '../../entity/contractor-type.entity';
import { DepartmentEntity } from '../../department/department.entity';

@Injectable()
export class ContractorService {
	private readonly logger = new Logger(ContractorService.name);

	constructor(
		private em: EntityManager,
		@InjectRepository(ContractorEntity)
		private contractorRepo: EntityRepository<ContractorEntity>,
		@InjectRepository(AddressEntity) private addressRepo: EntityRepository<AddressEntity>,
		@InjectRepository(ContactPhoneEntity)
		private phoneRepo: EntityRepository<ContactPhoneEntity>,
		@InjectRepository(ContactEntity) private contactRepo: EntityRepository<ContactEntity>,
		private realizationService: RealizationService,
		private dadataService: DadataService,
		private contractor1cService: Contractor1cService,
	) {}

	getRepo(): EntityRepository<ContractorEntity> {
		return this.contractorRepo;
	}

	async findOne(filter: {
		id?: number;
		code1c?: string;
		uid1c?: string;
	}): Promise<ContractorEntity> {
		const contractor = await this.contractorRepo.findOne(filter);
		if (!contractor) {
			throw new NotFoundException(`contractor by filter not found`);
		}
		return contractor;
	}

	async getAddresses(contractor: ContractorEntity): Promise<AddressEntity[]> {
		return this.addressRepo.find({
			clientAddress: { client: { clientContractors: { contractor } } },
		});
	}

	async getPhones(contractor: ContractorEntity): Promise<ContactPhoneEntity[]> {
		return this.phoneRepo.find({
			contact: { clientContact: { client: { clientContractors: { contractor } } } },
		});
	}

	async getContactsHasPhones(contractor: ContractorEntity): Promise<ContactEntity[]> {
		return this.contactRepo.find(
			{
				clientContact: {
					contact: { enabled: true, phones: { $ne: null } },
					client: { clientContractors: { contractor } },
				},
			},
			{ populate: ['phones'] },
		);
	}

	async getContacts(contractor: ContractorEntity): Promise<ContactEntity[]> {
		return this.contactRepo.find(
			{ clientContact: { client: { clientContractors: { contractor } } } },
			{ populate: ['phones'] },
		);
	}

	async filter(filter: ContractorFilterInterface): Promise<ContractorEntity[]> {
		const qb = this.em.createQueryBuilder(ContractorEntity, 'contractor');

		if (filter.id) {
			qb.andWhere({ id: filter.id });
		}
		if (filter.inn) {
			qb.andWhere({ inn: filter.inn });
		}

		if (filter.withSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withSale);
			qb.andWhere({ realizations: realQb });
			// .addSelect(['id', raw('sum(r2.sum)')])
			// .groupBy('id');
		}

		if (filter.withoutSale) {
			const realQb = this.realizationService.getFilterQuery(filter.withoutSale);
			qb.andWhere(
				raw([
					`not exists (${this.em
						.createQueryBuilder(RealizationEntity)
						.where({
							...{ contractor: { id: raw('contractor.id') }, ...(realQb as any) },
						})
						.getKnexQuery()})`,
				]),
			);
		}

		return qb.getResult();

		// const qb2 = this.em.createQueryBuilder(ContractorEntity, 'contractor');
		// qb2.where({ id: { $in: idsSum.map(i => i.id) } });
		//
		// const res = await qb2.execute();
	}

	/**
	 * Поиск контрагентов в БД и/или через dadata API
	 *
	 * @description Ищет контрагентов сначала в БД по ИНН и названию.
	 * Если ничего не найдено и включен флаг dadata, делает запрос в dadata API.
	 *
	 * @param search - Параметры поиска (searchQuery, dadata)
	 * @returns Результат поиска с контрагентами из БД и/или dadata
	 */
	async search(search: ContractorSearchType): Promise<ContractorSearchResult> {
		const result: ContractorSearchResult = {
			dbContractors: [],
			dadataContractors: [],
		};

		// Поиск в БД
		if (search.searchQuery) {
			const contractorRepository = this.em.getRepository(
				ContractorEntity,
			) as unknown as ContractorRepository;
			const dbContractors = await contractorRepository.searchByInnAndTitle(
				search.searchQuery,
				search.limit,
			);

			// Популируем связи для контрагентов из БД (type + связи с клиентами для отображения в поиске)
			await this.em.populate(dbContractors, [
				'type',
				'clientContractors',
				'clientContractors.client',
				'clientContractors.client.company',
			]);

			result.dbContractors = dbContractors;
		}

		// Если ничего не найдено в БД и включен поиск через dadata
		if (result.dbContractors.length === 0 && search.dadata && search.searchQuery) {
			result.dadataContractors = await this.dadataService.searchContractors(
				search.searchQuery,
			);
		}

		return result;
	}

	/**
	 * Создание нового контрагента с интеграцией в 1С
	 *
	 * @description Создает контрагента в БД, затем создает партнера и контрагента в 1С,
	 * сохраняет refKey в поле uid1c. Возвращает контрагента с загруженными связями.
	 *
	 * @param input - Данные для создания контрагента (ContractorCreateType)
	 * @returns Promise<ContractorEntity> - Созданный контрагент с uid1c и загруженными связями
	 * @throws NotFoundException если не найден тип контрагента
	 * @throws BadRequestException если ошибка при создании в 1С
	 */
	async createWith1c(input: ContractorCreateType): Promise<ContractorEntity> {
		const contractorRepository = this.em.getRepository(
			ContractorEntity,
		) as unknown as ContractorRepository;

		let contractor: ContractorEntity;

		try {
			// 1. Создаем контрагента в БД через репозиторий
			contractor = await contractorRepository.createContractor(this.em, input);
		} catch (error) {
			if (error instanceof NotFoundException) {
				throw error; // Пробрасываем NotFoundException как есть
			}
			// Обрабатываем другие ошибки БД (constraint violations, connection errors и т.д.)
			const errorMessage = error instanceof Error ? error.message : String(error);
			throw new BadRequestException(`Ошибка при создании контрагента в БД: ${errorMessage}`);
		}

		// 2. Популируем связи для работы с 1С
		await this.em.populate(contractor, ['type']);

		// Проверяем, что type загружен
		if (!contractor.type) {
			throw new NotFoundException(
				`ContractorType не загружен для контрагента ${contractor.id}`,
			);
		}

		let refKey: string;
		try {
			// 3. Создаем партнера и контрагента в 1С
			refKey = await this.contractor1cService.createContractorWithPartner(contractor);
		} catch (error) {
			// Ошибка уже обработана в Contractor1cService с указанием этапа
			// Логируем для контекста, что контрагент создан в БД, но не в 1С
			this.logger.error(
				`Контрагент ${contractor.id} создан в БД, но не создан в 1С. Ошибка: ${error instanceof Error ? error.message : String(error)}`,
			);
			throw error;
		}

		try {
			// 4. Обновляем uid1c через репозиторий
			const updatedContractor = await contractorRepository.updateUid1c(
				this.em,
				contractor.id,
				refKey,
			);

			// 5. Популируем связи для возврата
			await this.em.populate(updatedContractor, ['type']);

			return updatedContractor;
		} catch (error) {
			// Если не удалось обновить uid1c, но контрагент уже создан в БД и в 1С
			// Это критическая ситуация - контрагент в БД и в 1С, но uid1c не сохранен
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error(
				`КРИТИЧЕСКАЯ ОШИБКА: Контрагент ${contractor.id} создан в БД и в 1С (refKey: ${refKey}), но не удалось сохранить uid1c: ${errorMessage}`,
			);
			throw new BadRequestException(
				`Контрагент создан в БД и в 1С (refKey: ${refKey}), но не удалось сохранить uid1c: ${errorMessage}`,
			);
		}
	}

	/**
	 * Создание нового контрагента (без интеграции в 1С)
	 *
	 * @description Создает контрагента в БД. Загружает тип контрагента если передан typeId.
	 * Используется для внутренних целей, для создания с 1С используйте createWith1c.
	 *
	 * @param input - Данные для создания контрагента (ContractorCreateType)
	 * @returns Promise<ContractorEntity> - Созданный контрагент
	 */
	async create(input: ContractorCreateType): Promise<ContractorEntity> {
		const contractorRepository = this.em.getRepository(
			ContractorEntity,
		) as unknown as ContractorRepository;

		const contractor = await contractorRepository.createContractor(this.em, input);
		await this.em.populate(contractor, ['type']);

		return contractor;
	}

	/**
	 * Обновление существующего контрагента без создания новой записи.
	 */
	async update(input: ContractorUpdateType): Promise<ContractorEntity> {
		const contractor = await this.contractorRepo.findOne({ id: input.id });
		if (!contractor) {
			throw new NotFoundException(`Contractor with id ${input.id} not found`);
		}

		if (input.title !== undefined) contractor.title = input.title ?? null;
		if (input.inn !== undefined) contractor.inn = input.inn ?? null;
		if (input.kpp !== undefined) contractor.kpp = input.kpp ?? null;
		if (input.uid1c !== undefined) contractor.uid1c = input.uid1c ?? null;
		if (input.firstName !== undefined) contractor.firstName = input.firstName ?? null;
		if (input.secondName !== undefined) contractor.secondName = input.secondName ?? null;
		if (input.lastName !== undefined) contractor.lastName = input.lastName ?? null;
		if (input.fullName !== undefined) contractor.fullName = input.fullName ?? null;
		if (input.address !== undefined) contractor.address = input.address ?? null;

		if (input.typeId !== undefined) {
			const contractorType = await this.em.findOne(ContractorTypeEntity, { id: input.typeId });
			if (!contractorType) {
				throw new NotFoundException(`ContractorType with id ${input.typeId} not found`);
			}
			contractor.type = contractorType;
		}

		await this.em.persistAndFlush(contractor);
		await this.em.populate(contractor, ['type']);
		return contractor;
	}

	/**
	 * Создание контрагента через SOAP протокол в 1С (старый метод)
	 *
	 * @description Создает контрагента в 1С через SOAP веб-сервис, затем сохраняет в БД с code1c.
	 * Повторяет логику старого контроллера postContractor.
	 *
	 * @important Проблема с кириллицей в SOAPAction:
	 * Методы SOAP с кириллическими названиями (например, "СозданиеКонтрагента") создают SOAPAction
	 * заголовок с кириллицей, что недопустимо в HTTP заголовках (ошибка "Invalid character in header content").
	 *
	 * Решение: Перехватываем установку SOAPAction на трех уровнях:
	 * 1. Переопределяем метод request - модифицируем заголовки перед отправкой HTTP запроса
	 * 2. Переопределяем addHttpHeader - перехватываем установку SOAPAction через этот метод
	 * 3. Переопределяем сам метод СозданиеКонтрагента - устанавливаем пустой SOAPAction перед вызовом
	 *
	 * Пустой SOAPAction ("") допустим по спецификации SOAP 1.1 и принимается большинством серверов.
	 *
	 * @param input - Данные для создания контрагента через SOAP
	 * @param departmentId - ID отдела для определения региона
	 * @returns Promise<ContractorEntity> - Созданный контрагент с code1c
	 * @throws BadRequestException если ошибка при создании в 1С или контрагент уже существует
	 */
	async createContractorViaSoap(
		input: ContractorCreateType & {
			address?: string | null;
		},
		departmentId: number,
	): Promise<ContractorEntity> {
		// Для использования SOAP нужен пакет: npm install soap

		const soap = require('soap');

		// Загружаем отдел
		const department = await this.em.findOne(DepartmentEntity, { id: departmentId });
		if (!department) {
			throw new NotFoundException(`Department with id ${departmentId} not found`);
		}

		// Маппинг названия отдела (региона) для партнера
		const departmentTitle = department.title;
		let partnerTitle: string = departmentTitle || '';
		const departmentMapping: Record<string, string> = {
			'Ростов-на-Дону': 'Краснодар',
			'Санкт-Петербург': 'Москва',
			Новокузнецк: 'Новосибирск',
			Владивосток: 'Хабаровск',
			'Набережные Челны': 'Москва',
		};
		partnerTitle = departmentMapping[partnerTitle] || partnerTitle;

		// Загружаем тип контрагента (как на старом сайте: RequisiteType::find()->getTitle())
		const contractorType = await this.em.findOne(ContractorTypeEntity, {
			id: input.typeId || 1,
		});
		if (!contractorType) {
			throw new NotFoundException(`ContractorType with id ${input.typeId || 1} not found`);
		}

		// ТипКлиента для 1С: из БД (title), как на старом сайте; fallback — захардкоженные значения 1С
		const typeTitleMap: Record<number, string> = {
			1: 'Юридическое лицо',
			2: 'Частный предприниматель',
			3: 'Частное лицо',
		};
		const titleRTI = typeTitleMap[contractorType.id] || 'Юридическое лицо';

		// Формируем название контрагента
		let contractorTitle = input.title || '';
		if (contractorType.id === 3) {
			// Для частного лица: "ЧЛ Фамилия Имя Отчество"
			const parts: string[] = [];
			if (input.lastName) parts.push(input.lastName);
			if (input.firstName) parts.push(input.firstName);
			if (input.secondName) parts.push(input.secondName);
			contractorTitle = 'ЧЛ ' + parts.join(' ');
		}

		// Подключение к SOAP сервису 1С
		const wsdl = 'http://10.0.20.157/alfaavto_prodservis/ws/ets2.1cws?wsdl';
		let client: any;
		try {
			// Используем wsdl_headers для Basic Auth
			const auth = Buffer.from('admin:123').toString('base64');
			client = await soap.createClientAsync(wsdl, {
				wsdl_headers: {
					Authorization: `Basic ${auth}`,
				},
				trace: true,
				features: 0x00000001, // SOAP_USE_XSI_ARRAY_TYPE
			});

			// Также устанавливаем Basic Auth для всех запросов
			const BasicAuthSecurity = soap.BasicAuthSecurity || soap.security?.BasicAuthSecurity;
			if (BasicAuthSecurity) {
				client.setSecurity(new BasicAuthSecurity('admin', '123'));
			}

			// Устанавливаем заголовок Content-Type с правильной кодировкой для кириллицы
			client.addHttpHeader('Content-Type', 'text/xml; charset=utf-8');
		} catch (error) {
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error(`Ошибка при подключении к SOAP сервису 1С: ${errorMessage}`);
			throw new BadRequestException(
				`Ошибка при подключении к SOAP сервису 1С: ${errorMessage}`,
			);
		}

		// В 1С: Название — короткое (title), НазваниеПолное — полное (fullName), при отсутствии — title
		const fullNameFor1C = input.fullName?.trim() || contractorTitle;
		const params: Record<string, string> = {
			Название: contractorTitle,
			НазваниеПолное: fullNameFor1C,
			ТипКлиента: titleRTI,
			ВидОтношений: 'Покупатель',
			ИНН: input.inn || '',
			КПП: input.kpp || '',
			КодОКПО: '',
			Адрес: input.address || '',
			Телефон: '',
			Емайл: '',
			Регион: partnerTitle,
			ЧлИмя: input.firstName || '',
			ЧлФимилия: input.lastName || '',
			ЧлОтчество: input.secondName || '',
			ЦБшка: '',
			ЭтоКомпания: 'Нет',
			ЦБшкаПсевдонима: '',
			МассивКонтрагентов: '',
		};

		/**
		 * Вызов SOAP метода создания контрагента в 1С
		 *
		 * @description
		 * ВАЖНО: Методы SOAP с кириллическими названиями (например, "СозданиеКонтрагента")
		 * создают SOAPAction заголовок с кириллицей, что недопустимо в HTTP заголовках
		 * (ошибка "Invalid character in header content").
		 *
		 * Решение: Перехватываем установку SOAPAction на нескольких уровнях:
		 * 1. Переопределяем метод request - модифицируем заголовки перед отправкой HTTP запроса
		 * 2. Переопределяем addHttpHeader - перехватываем установку SOAPAction через этот метод
		 * 3. Переопределяем сам метод СозданиеКонтрагента - устанавливаем пустой SOAPAction перед вызовом
		 *
		 * Пустой SOAPAction ("") допустим по спецификации SOAP 1.1 и принимается большинством серверов.
		 *
		 * @param params - Параметры для создания контрагента
		 * @returns Promise<string> - code1c контрагента из ответа 1С
		 */
		let answer: string;
		let originalRequest: any = null;
		let originalAddHttpHeader: any = null;
		let originalMethod: any = null;
		try {
			// Проверяем наличие метода
			if (!client.СозданиеКонтрагента) {
				throw new BadRequestException('Метод СозданиеКонтрагента не найден в SOAP клиенте');
			}

			/**
			 * Уровень 1: Перехватываем метод request для модификации заголовков перед отправкой HTTP запроса
			 * Это последний уровень перед отправкой, здесь можно гарантированно изменить заголовки
			 */
			originalRequest = (client as any).request;
			if (originalRequest) {
				(client as any).request = function (options: any, callback: any) {
					// Модифицируем заголовки перед отправкой запроса
					if (options && options.headers && options.headers.SOAPAction) {
						const soapAction = options.headers.SOAPAction;
						// Если SOAPAction содержит кириллицу, заменяем на пустой
						if (typeof soapAction === 'string' && /[А-Яа-яЁё]/.test(soapAction)) {
							options.headers.SOAPAction = '""';
						}
					}
					// Вызываем оригинальный метод request
					return originalRequest.call(this, options, callback);
				};
			}

			/**
			 * Уровень 2: Перехватываем addHttpHeader для перехвата установки SOAPAction через этот метод
			 * Библиотека soap может устанавливать заголовки через addHttpHeader
			 */
			originalAddHttpHeader = client.addHttpHeader;
			if (originalAddHttpHeader) {
				client.addHttpHeader = function (name: string, value: string) {
					if (
						name === 'SOAPAction' &&
						typeof value === 'string' &&
						/[А-Яа-яЁё]/.test(value)
					) {
						// Заменяем SOAPAction с кириллицей на пустой
						return originalAddHttpHeader.call(this, name, '""');
					}
					return originalAddHttpHeader.call(this, name, value);
				};
			}

			/**
			 * Уровень 3: Перехватываем сам метод СозданиеКонтрагента, чтобы установить пустой SOAPAction перед вызовом
			 * Это самый ранний уровень перехвата, устанавливаем пустой SOAPAction до того, как библиотека установит свой
			 */
			originalMethod = client.СозданиеКонтрагента;
			client.СозданиеКонтрагента = function (
				args: any,
				callback: any,
				options: any,
				extraHeaders: any,
			) {
				// Устанавливаем пустой SOAPAction перед вызовом метода
				if (client.addHttpHeader) {
					client.addHttpHeader('SOAPAction', '""');
				}
				// Вызываем оригинальный метод
				return originalMethod.call(this, args, callback, options, extraHeaders);
			};

			// В библиотеке soap методы вызываются без суффикса Async, но возвращают промис через callback
			const result = await new Promise<any>((resolve, reject) => {
				client.СозданиеКонтрагента(params, (err: any, result: any) => {
					// Восстанавливаем оригинальные методы после вызова
					if (originalRequest) {
						(client as any).request = originalRequest;
					}
					if (originalAddHttpHeader) {
						client.addHttpHeader = originalAddHttpHeader;
					}
					client.СозданиеКонтрагента = originalMethod;
					if (err) {
						reject(err);
					} else {
						resolve(result);
					}
				});
			});
			// Результат содержит свойство return (как в PHP: ->return)
			answer = result?.return || result || '';
		} catch (error) {
			// Восстанавливаем оригинальный метод в случае ошибки
			if ((client as any).request && originalRequest) {
				(client as any).request = originalRequest;
			}
			const errorMessage = error instanceof Error ? error.message : String(error);
			this.logger.error(`Ошибка при вызове SOAP метода СозданиеКонтрагента: ${errorMessage}`);
			throw new BadRequestException(
				`Ошибка при создании контрагента в 1С через SOAP: ${errorMessage}`,
			);
		}

		// Обрабатываем ответ от 1С
		let code1c: string;
		const errorMessageAlreadyExists =
			'Контрагент с таким ИНН и КПП уже есть в базе. Операция отменена.';

		if (answer === errorMessageAlreadyExists) {
			// Ищем существующего контрагента по ИНН и КПП
			const existingContractor = await this.contractorRepo.findOne({
				inn: input.inn || undefined,
				kpp: input.kpp || undefined,
			});

			if (!existingContractor) {
				throw new BadRequestException('Дичь', answer);
			}

			code1c = existingContractor.code1c || '';
			if (!code1c) {
				throw new BadRequestException('Контрагент найден в БД, но code1c отсутствует');
			}
		} else if (answer.length > 10) {
			// Ошибка от веб-сервиса 1С
			throw new BadRequestException(`Веб-сервис 1С: ${answer}`);
		} else {
			// Успешное создание - code1c в ответе
			code1c = answer;
		}

		// Создаем контрагента в БД
		const contractorRepository = this.em.getRepository(
			ContractorEntity,
		) as unknown as ContractorRepository;

		const contractor = await contractorRepository.createContractor(this.em, {
			...input,
			title: contractorTitle,
		});

		// Устанавливаем code1c (deprecated поле, но нужно для совместимости)
		contractor.code1c = code1c;
		await this.em.persistAndFlush(contractor);

		await this.em.populate(contractor, ['type']);

		return contractor;
	}
}
