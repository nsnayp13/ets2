export enum BULL_QUEUES {
	YADIRECT = 'YADIRECT',
	ORDERS = 'ORDERS',
	ORDERS_1C = 'ORDERS_1C',
	REALIZATIONS = 'REALIZATIONS',
	LOYALTY = 'LOYALTY',
	Events = 'events',
	PRICELIST_UPLOADS = 'PRICELIST_UPLOADS',
	CALLS = 'CALLS', // обрабатывает события звонков с астериска и мегафон
	MANGO = 'MANGO', // обрабатывает события от Mango
	WINTERRA = 'WINTERRA', // обрабатывает задачи WinterraAI (транскрибация)
	HIT = 'HIT', // обрабатывает каждый пробой на сайте
	TELEGRAM = 'TELEGRAM',
	AVITO = 'AVITO',
	ONE_S = 'ONE_S',
	ACCOUNT = 'ACCOUNT',
	OZON = 'OZON',
	ONE_S_OFFERS_PROCESSING = 'ONE_S_OFFERS_PROCESSING',
	NOTIFICATIONS = 'NOTIFICATIONS',
	BITRIX = 'BITRIX',
	BITRIX_CHAT = 'BITRIX_CHAT', // чат открытых линий для заявок на возврат
	CLIENT_ANALYS = 'CLIENT_ANALYS', // обработка анализа взаимодействия с клиентом
}
