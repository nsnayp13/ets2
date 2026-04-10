export enum BULL_JOBS_TELEGRAM {
	TELEGRAM_ORDER_NOTIFICATION = 'telegramOrderNotification',
	ORDER_1C_CREATE_FAIL = 'ORDER_1C_CREATE_FAIL',
	USER_NOTIFICATION = 'USER_NOTIFICATION',
}

export enum BULL_JOBS_EVENTS {
	EMAIL_ATTACHMENT_SAVE = 'EMAIL_ATTACHMENT_SAVE',
	PROCESS_PRICELIST_FILE = 'PROCESS_PRICELIST_FILE',
	/** Админ: найти последнее IMAP-письмо от отправителя прайса и прогнать через тот же конвейер автозагрузки */
	FORCE_LATEST_AUTOLOAD_EMAIL_FETCH = 'FORCE_LATEST_AUTOLOAD_EMAIL_FETCH',
}

export enum ORDER_1C_JOBS {
	ORDER_1C_CREATE = 'ORDER_1C_CREATE',
	ORDER_1C_PEREHOD_CREATE = 'ORDER_1C_PEREHOD_CREATE',
	ORDER_1C_TRANSFER_CREATE = 'ORDER_1C_TRANSFER_CREATE',
	ORDER_1C_REFUND_CREATE = 'ORDER_1C_REFUND_CREATE',
}

export enum BITRIX_JOBS {
	SYNC_USERS = 'SYNC_USERS',
	WEBHOOK_EVENT = 'WEBHOOK_EVENT',
	CREATE_LEAD_FROM_REGISTRATION = 'CREATE_LEAD_FROM_REGISTRATION',
	CREATE_DEAL_FROM_MANGO_CALL = 'CREATE_DEAL_FROM_MANGO_CALL',
	CREATE_DEAL_FROM_CALLBACK_REQUEST = 'CREATE_DEAL_FROM_CALLBACK_REQUEST',
	PROCESS_UNLINKED_CALL = 'PROCESS_UNLINKED_CALL',
	CREATE_DEAL_UNKNOWN_PHONE = 'CREATE_DEAL_UNKNOWN_PHONE',
	PROCESS_LOYAL_CLIENTS = 'PROCESS_LOYAL_CLIENTS',
	CREATE_DEAL_FROM_MANGO_ACCOUNT = 'CREATE_DEAL_FROM_MANGO_ACCOUNT',
	/** Событие обновления сделки от вебхука Битрикс24 */
	DEAL_WEBHOOK_EVENT = 'DEAL_WEBHOOK_EVENT',
	/** Обработка заказов из order_onec_status для создания/обновления сделок в воронке 18 */
	PROCESS_ORDERS = 'PROCESS_ORDERS',
	/** Обработка перемещений из dash_ora_product_move для создания/обновления сделок в воронке 24 */
	PROCESS_MOVES = 'PROCESS_MOVES',
	/** Обработка ПДЗ из dash_pdz для создания/обновления сделок в воронке 28 */
	PROCESS_PDZ = 'PROCESS_PDZ',
}

export enum BITRIX_CHAT_JOBS {
	/** Создать сделку в воронке 30 и чат Open Lines при создании заявки на возврат */
	CREATE_REFUND_DEAL_AND_CHAT = 'CREATE_REFUND_DEAL_AND_CHAT',
	/** Отправить сообщение из нашей системы в Open Lines Bitrix */
	SEND_MESSAGE_TO_BITRIX = 'SEND_MESSAGE_TO_BITRIX',
	/** Обработать входящее сообщение из Bitrix Open Lines (webhook) */
	INCOMING_MESSAGE_FROM_BITRIX = 'INCOMING_MESSAGE_FROM_BITRIX',
	/** Обработать изменение стадии сделки в воронке 30 (webhook) */
	REFUND_DEAL_STAGE_CHANGED = 'REFUND_DEAL_STAGE_CHANGED',
	/** Отправить вложение в Bitrix (файл из FileEntity) */
	SEND_ATTACHMENT_TO_BITRIX = 'SEND_ATTACHMENT_TO_BITRIX',
	/** Скачать вложение из Bitrix и сохранить в FileEntity */
	DOWNLOAD_ATTACHMENT_FROM_BITRIX = 'DOWNLOAD_ATTACHMENT_FROM_BITRIX',
}

export enum CALL_JOBS {
	MANGO_CALL_EVENT = 'MANGO_CALL_EVENT',
	MANGO_REQUEST_EVENT = 'MANGO_REQUEST_EVENT',
}

export enum WINTERRA_JOBS {
	FETCH_WINTERRA_TRANSCRIPT = 'FETCH_WINTERRA_TRANSCRIPT',
}
