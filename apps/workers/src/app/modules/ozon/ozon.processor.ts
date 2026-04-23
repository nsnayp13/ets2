import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager } from '@mikro-orm/postgresql';
import {
	BonusCalculationService,
	BonusPersonEntity,
	BonusPersonRewardEntity,
	ClientContractorEntity,
	ClientEntity,
	PeriodService,
	RealizationEntity,
	RealizationService,
} from '@ets/service';
import { Period } from '@ets/types/ts';

@Processor(BULL_QUEUES.OZON)
export class OzonProcessor extends WorkerHost {
	private logger = new Logger(OzonProcessor.name);

	constructor(
		private em: EntityManager,
		private realizationService: RealizationService,
		private bonusCalculationService: BonusCalculationService,
		private periodService: PeriodService,
	) {
		super();
	}

	@CreateRequestContext()
	async process(_job: Job): Promise<any> {
		this.logger.debug('process ozon');
		return await this.handleOzonRewards(this.periodService.toDate(Period.TODAY));
	}

	// @CreateRequestContext()
	// async onApplicationBootstrap() {
	// 	try {
	// 		this.logger.log('Starting bonus rewards processing on application bootstrap');
	// 		await this.handleOzonRewards([new Date('2025-09-01'), new Date('2025-11-30')]);
	// 	} catch (error) {
	// 		this.logger.error(
	// 			`Error in onApplicationBootstrap: ${error instanceof Error ? error.message : 'Unknown error'}`,
	// 			error instanceof Error ? error.stack : undefined,
	// 		);
	// 	}
	// }

	/**
	 * Обрабатывает создание бонусных наград для реализаций OZON
	 *
	 * @description
	 * Основная функция для создания бонусных наград бонусным лицам за реализацию товаров.
	 * Система работает по принципу: бонусное лицо получает награду за реализацию товаров
	 * в подразделении, к которому у него есть доступ.
	 *
	 * @businessRequirements
	 *
	 * 1. **Условия для создания награды:**
	 *    - Реализация должна быть оплачена (isPaid = true)
	 *    - Реализация должна быть в указанном периоде (datePayment в диапазоне)
	 *    - У реализации должен быть партнер (подразделение) и контрагент
	 *    - В bonus_person_reward не должно быть ни одной строки с ссылкой на эту реализацию
	 *      (ни тип, ни bonus_person не важны — одна выплата на документ)
	 *
	 * 2. **Условия для бонусного лица:**
	 *    - Бонусное лицо должно быть одобрено (approved = true)
	 *    - У бонусного лица в bonus_person_department есть подразделение реализации (partner_id)
	 *    - Дата создания бонусного лица должна быть раньше даты реализации
	 *    - company_id: с company на документе (если есть company_department_id), иначе — если среди
	 *      карточек компании по этому контрагенту ровно один кандидат с доступом к partner_id реализации
	 *    - Рассматриваются только клиенты (company_department) этой компании, у которых в
	 *      company_department_contractor есть этот контрагент; по контактам ищется bonus_person
	 *    - Кто получает баллы, определяется списком bonus_person_department у участника (совпадение
	 *      с partner_id реализации), а не совпадением company_department_id документа с карточкой
	 *    - При нескольких подходящих участниках в одной компании — минимальный id bonus_person
	 *      (детерминированно) и предупреждение в лог
	 *
	 * 3. **Расчет награды:**
	 *    - Награда рассчитывается на основе товаров в реализации
	 *    - Для каждого товара ищется ставка бонуса по бренду (BonusPersonBrandRate)
	 *    - Если ставка найдена: награда = (сумма товара / 1000) * ставка
	 *    - Если ставка не найдена, но бренд в списке дефолтных: награда = (сумма товара / 1000) * 10
	 *    - Дефолтные бренды: ['24', '3187', '48', '202', '344903', '2']
	 *    - Итоговая награда округляется до целого числа
	 *    - Награда создается только если итоговая сумма > 0
	 *
	 * 4. **Создание награды:**
	 *    - Тип награды: BonusRewardType с id = 2
	 *    - Описание: "Реализация id {realizationId}"
	 *    - Заголовок: "Реализация от {дата реализации}"
	 *    - Связь с реализацией устанавливается через поле realization
	 *
	 * 5. **Обработка ошибок:**
	 *    - Каждая реализация обрабатывается в try-catch блоке
	 *    - При ошибке возвращается сообщение об ошибке вместо id награды
	 *    - Обработка продолжается для следующих реализаций
	 *
	 * @param period - Период для обработки [начальная дата, конечная дата]
	 * @returns Массив результатов обработки с id реализации и id награды или сообщением об ошибке
	 *
	 * @example
	 * ```typescript
	 * const results = await handleOzonRewards([
	 *   new Date('2025-01-01'),
	 *   new Date('2025-01-31')
	 * ]);
	 * // Результат: [
	 * //   { realizationId: 123, reward: 456 },
	 * //   { realizationId: 124, reward: "Error: Bonus calculation failed" }
	 * // ]
	 * ```
	 */
	private async handleOzonRewards(
		period: [Date, Date],
	): Promise<Array<{ realizationId: number; reward: number | string }>> {
		// Создаем отдельный EntityManager для чтения данных
		const readEm = this.em.fork();

		// Получаем все оплаченные реализации за период с партнерами
		const realizations = await readEm
			.createQueryBuilder(RealizationEntity, 'r')
			.leftJoinAndSelect('r.contractor', 'c')
			.leftJoinAndSelect('r.department', 'd')
			.leftJoinAndSelect('r.client', 'rClient')
			.leftJoinAndSelect('rClient.company', 'rCompany')
			.where({
				$and: [
					{ isPaid: true },
					{ bonusPersonReward: null },
					{ datePayment: { $gte: period[0], $lte: period[1] } },
					{ department: { $ne: null } },
					{ contractor: { $ne: null } },
				],
			})
			.getResult();

		const results: Array<{ realizationId: number; reward: number | string }> = [];
		this.logger.log(`Found ${realizations.length} realizations to process`);

		let createdCount = 0;
		let errorCount = 0;

		for await (const realization of realizations) {
			try {
				if (!realization.contractor) continue;

				const rewardAlready = await readEm.count(BonusPersonRewardEntity, {
					realization: realization.id,
				});
				if (rewardAlready > 0) continue;

				const bonusPerson = await this.resolveOzonBonusPerson(readEm, realization);
				if (!bonusPerson) continue;

				const reward = await this.bonusCalculationService.createBonusPersonReward(
					bonusPerson,
					realization,
				);

				if (reward) {
					await this.em.persistAndFlush(reward);
					createdCount++;
					results.push({
						realizationId: realization.id,
						reward: reward.id,
					});
				}
			} catch (error) {
				errorCount++;
				results.push({
					realizationId: realization.id,
					reward: error instanceof Error ? error.message : 'Unknown error',
				});
			}
		}

		await this.em.flush();

		this.logger.log(
			`Bonus rewards processing completed: ${createdCount} created, ${errorCount} errors, ${realizations.length} total`,
		);

		return results;
	}

	/**
	 * Участник Ozon: та же company_id, контрагент привязан к карточкам этой компании; среди контактов
	 * ищем bonus_person, у которого в bonus_person_department есть подразделение реализации
	 * (partner_id). Совпадение company_department_id документа с карточкой контакта не используется.
	 */
	private async resolveOzonBonusPerson(
		readEm: EntityManager,
		realization: RealizationEntity,
	): Promise<BonusPersonEntity | null> {
		const contractor = realization.contractor;
		const department = realization.department;
		if (!contractor || !department) return null;

		const contractorId = contractor.id;
		const realizationDeptId = department.id;
		const realizationPeriod = realization.period;

		const links = await readEm.find(
			ClientContractorEntity,
			{ contractor: contractorId },
			{ populate: ['client.company', 'client.department'] },
		);
		if (!links.length) return null;

		let companyId: number | null = realization.client?.company?.id ?? null;
		if (companyId == null) {
			const companiesWithDeptMatch = new Set<number>();
			for (const link of links) {
				await readEm.populate(link.client, [
					'clientContacts.contact.bonusPerson.departments.department',
				]);
				for (const clc of link.client.clientContacts) {
					const bp = clc.contact.bonusPerson;
					if (!bp?.approved) continue;
					if (bp.dateCreate >= realizationPeriod) continue;
					const ok = bp.departments
						.getItems()
						.some(bpd => bpd.department.id === realizationDeptId);
					if (ok) companiesWithDeptMatch.add(link.client.company.id);
				}
			}
			companyId = companiesWithDeptMatch.size === 1 ? [...companiesWithDeptMatch][0]! : null;
		}
		if (companyId == null) return null;

		const clientsInCompany = new Map<number, ClientEntity>();
		for (const link of links) {
			if (link.client.company.id !== companyId) continue;
			clientsInCompany.set(link.client.id, link.client);
		}
		if (!clientsInCompany.size) return null;

		const byBonusPersonId = new Map<number, BonusPersonEntity>();

		for (const client of clientsInCompany.values()) {
			await readEm.populate(client, ['clientContacts.contact.bonusPerson.departments.department']);
			for (const clc of client.clientContacts) {
				const bp = clc.contact.bonusPerson;
				if (!bp?.approved) continue;
				if (bp.dateCreate >= realizationPeriod) continue;
				const deptAllowed = bp.departments
					.getItems()
					.some(bpd => bpd.department.id === realizationDeptId);
				if (!deptAllowed) continue;
				byBonusPersonId.set(bp.id, bp);
			}
		}

		const finals = [...byBonusPersonId.values()].sort((a, b) => a.id - b.id);
		if (!finals.length) return null;

		if (finals.length > 1) {
			this.logger.warn(
				`Ozon: для реализации ${realization.id} в компании ${companyId} найдено ${finals.length} участников с доступом к partner_id=${realizationDeptId}, выбран bonus_person.id=${finals[0].id}`,
			);
		}

		return finals[0]!;
	}
}
