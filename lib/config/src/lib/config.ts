export const RedisConfig = {
	host: '10.0.20.155',
	port: 6379,
	password: 'RedisPass1',
	username: 'default',
};

export const TelegramToken = '6338872750:AAEjJChlO1kdteUfq2VBrzq6V-xyGDtOPJg';

export enum BULL_QUEUES {
	YADIRECT = 'YADIRECT',
	ORDER = 'ORDER',
	REALIZATIONS = 'REALIZATIONS',
	LOYALTY = 'LOYALTY',
	Events = 'events',
	OTHER = 'OTHER',
	TRANSCRIBE = 'transcribe',
	CALLS = 'CALLS', // обрабатывает события звонков с астериска и мегафон
	HIT = 'HIT', // обрабатывает каждый пробой на сайте
	TELEGRAM = 'TELEGRAM',
  AVITO = 'AVITO',
  BONUS = 'BONUS',
  ACCOUNT = 'ACCOUNT',
}
