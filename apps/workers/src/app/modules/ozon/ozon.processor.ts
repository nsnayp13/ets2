import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BULL_QUEUES } from '@ets/config';
import { Logger } from '@nestjs/common';
import { CreateRequestContext, EntityManager, raw } from '@mikro-orm/postgresql';
import {
	BonusCalculationService,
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
	 *    - Не должно быть существующей награды за эту реализацию
	 *
	 * 2. **Условия для бонусного лица:**
	 *    - Бонусное лицо должно быть одобрено (approved = true)
	 *    - Бонусное лицо должно иметь доступ к подразделению реализации
	 *    - Дата создания бонусного лица должна быть раньше даты реализации
	 *    - Бонусное лицо должно быть связано с контрагентом через цепочку:
	 *      contractor -> clientContractors -> client -> clientContacts -> contact -> bonusPerson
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
			.leftJoinAndSelect('c.clientContractors', 'cc')
			.leftJoinAndSelect('cc.client', 'cl')
			.leftJoinAndSelect('cl.clientContacts', 'clc')
			.leftJoinAndSelect('clc.contact', 'cont')
			.leftJoinAndSelect('cont.bonusPerson', 'bp')
			.leftJoinAndSelect('bp.departments', 'bpd')
			.where({
				$and: [
					{ isPaid: true },
					{ bonusPersonReward: null },
					{ datePayment: { $gte: period[0], $lte: period[1] } },
					{ department: { $ne: null } },
					{ contractor: { $ne: null } },
					{ 'bp.approved': true },
				],
			})
			.andWhere(raw('bpd.department_id = d.id')) // Проверяем, что подразделение бонусного лица совпадает с подразделением реализации
			.andWhere(raw('bp.date_create < r.period')) // Проверяем дату создания
			.getResult();

		const results: Array<{ realizationId: number; reward: number | string }> = [];
		this.logger.log(`Found ${realizations.length} realizations to process`);

		let createdCount = 0;
		let errorCount = 0;

		for await (const realization of realizations) {
			try {
				if (!realization.contractor) continue;

				// Получаем бонусное лицо из уже загруженных данных
				const bonusPerson =
					realization.contractor.clientContractors[0]?.client.clientContacts[0]?.contact
						.bonusPerson;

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
}
