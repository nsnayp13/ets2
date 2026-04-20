import { gql } from 'apollo-angular';

/**
 * Колонки канбана (по `STATUS_ID_TO_STAGE_MAP` в bitrix-move-handler).
 * Статусы 5–7 не показываем — карточки с ними попадают в блок «Другие статусы».
 */
/** Порядок колонок как на доске перемещений (воронка ORA). */
export const ORA_MOVE_KANBAN_STATUS_COLUMNS: ReadonlyArray<{ id: number; title: string }> = [
	{ id: 1, title: 'Заявка на перемещение' },
	{ id: 2, title: 'Сборка на складе-отправителе' },
	{ id: 8, title: 'Отправка в ТК' },
	{ id: 3, title: 'Транспортировка' },
	{ id: 9, title: 'Получен на склад (от ТК)' },
	{ id: 4, title: 'Приёмка на складе-получателя' },
];

export const ADMIN_DASH_ORA_PRODUCT_MOVES = gql`
	query AdminDashOraProductMoves {
		adminDashOraProductMoves {
			documentId
			deadline
			datePlanDealEnd
			dateFactDealEnd
			daysOverdue
			description
			deviantDays
			deviantDaysAcceptanceTarget
			deviantDaysPickingSource
			deviantDaysReceivedAtWarehouse
			deviantDaysRequest
			deviantDaysSendingToTk
			deviantDaysTransit
			dm
			bitrix
			info
			status {
				id
				name
			}
			responsibleUser {
				id
				fullName
				shortName
				lastName
				name
				photoFile {
					filepath
				}
			}
		}
	}
`;
