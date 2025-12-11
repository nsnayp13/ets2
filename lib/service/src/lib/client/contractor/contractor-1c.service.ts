import { Injectable, Logger } from '@nestjs/common';
import { ContractorEntity } from '../../entity/contractor.entity';
import { OdataBuilderServiceKATestPerehod, ODATA_REPO_KA } from '../../odata/odata-builder.service';
import * as OdataKA from '../../odata/odata_ka/StandardOdataModel';

/**
 * Сервис для создания контрагента в 1С через КА perehod
 */
@Injectable()
export class Contractor1cService {
	private readonly logger = new Logger(Contractor1cService.name);

	constructor(private readonly ka: OdataBuilderServiceKATestPerehod) {}

	/**
	 * Создает партнера и контрагента в 1С
	 * @param contractor - Контрагент из БД
	 * @returns Ref_Key созданного контрагента
	 */
	async createContractorWithPartner(contractor: ContractorEntity): Promise<string> {
		this.logger.log(`Создаем партнера и контрагента: ${contractor.title}`);
		const partnerKey = await this.createPartner(contractor);
		const contractorKey = await this.createContractor(contractor, partnerKey);
		return contractorKey;
	}

	/**
	 * Создает партнера в 1С
	 * @param contractor - Контрагент из БД
	 * @returns Ref_Key созданного партнера
	 */
	private async createPartner(contractor: ContractorEntity): Promise<string> {
		this.logger.log(`Создаем партнера: ${contractor.title}`);
		const data: Partial<OdataKA.Catalog_Партнеры> = {
			Description: contractor.title ?? '',
			НаименованиеПолное: contractor.fullName ?? contractor.title ?? '',
		};
		const send = await this.ka
			.getRepository<OdataKA.Catalog_Партнеры>(ODATA_REPO_KA.Catalog_Партнеры)
			.create(data);
		this.logger.log(`Код созданного партнера: ${send.Ref_Key}`);
		return send.Ref_Key;
	}

	/**
	 * Создает контрагента в 1С
	 * @param contractor - Контрагент из БД
	 * @param partnerGuid - Ref_Key партнера
	 * @returns Ref_Key созданного контрагента
	 */
	private async createContractor(
		contractor: ContractorEntity,
		partnerGuid: string,
	): Promise<string> {
		this.logger.log(`Создаем контрагента: ${contractor.title}`);

		// Генерируем UUID для контрагента если его нет
		const contractorGuid = contractor.uid1c || this.generateUuid();

		const data: Partial<OdataKA.Catalog_Контрагенты> = {
			Ref_Key: contractorGuid,
			Description: contractor.title ?? '',
			НаименованиеПолное: contractor.fullName ?? contractor.title ?? '',
			НалоговыйНомер: contractor.code1c ?? '',
			КодАльфа: contractor.code1c ?? '',
			ЮридическоеФизическоеЛицо:
				contractor.type.id === 1 ? 'ЮридическоеЛицо' : 'ФизическоеЛицо',
			ИНН: contractor.inn ?? '',
			КПП: contractor.kpp ?? '',
			Партнер_Key: partnerGuid,
			ЮрФизЛицо:
				contractor.type.id === 1
					? 'ЮрЛицо'
					: contractor.type.id === 2
						? 'ИндивидуальныйПредприниматель'
						: 'ФизЛицо',
		};
		const send = await this.ka
			.getRepository<OdataKA.Catalog_Контрагенты>(ODATA_REPO_KA.Catalog_Контрагенты)
			.create(data);
		this.logger.log(`Код созданного контрагента: ${send.Ref_Key}`);
		return send.Ref_Key;
	}

	/**
	 * Генерирует UUID для контрагента
	 * @returns UUID строка
	 */
	private generateUuid(): string {
		return crypto.randomUUID();
	}
}
