export const RedisConfig = {
	host: '10.0.20.155',
	port: 6379,
	password: 'RedisPass1',
	username: 'default',
};

export const TelegramToken = '6338872750:AAEjJChlO1kdteUfq2VBrzq6V-xyGDtOPJg';



export enum BULL_QUEUES {
	YADIRECT = 'YADIRECT',
	ORDERS = 'ORDERS',
	REALIZATIONS = 'REALIZATIONS',
	LOYALTY = 'LOYALTY',
	Events = 'events',
	CALLS = 'CALLS', // обрабатывает события звонков с астериска и мегафон
	HIT = 'HIT', // обрабатывает каждый пробой на сайте
	TELEGRAM = 'TELEGRAM',
	AVITO = 'AVITO',
	ONE_S = 'ONE_S',
	ACCOUNT = 'ACCOUNT',
	OZON = 'OZON',
	ONE_S_OFFERS_PROCESSING = 'ONE_S_OFFERS_PROCESSING',
	NOTIFICATIONS = 'NOTIFICATIONS',
}

// SMTP (Yandex) настройки могут приходить как URL и/или как логин/пароль
const yandexHost = process.env.SMTP_YANDEX_HOST;
const yandexLogin = process.env.SMTP_YANDEX_LOGIN;
const yandexPassword = process.env.SMTP_YANDEX_PASSWORD;

let mailHost = process.env.MAIL_HOST || '127.0.0.1';
let mailPort = Number(process.env.MAIL_PORT || 25);
let mailSecure = process.env.MAIL_SECURE === 'true';

if (yandexHost) {
	try {
		const hostString = /:\/\//.test(yandexHost) ? yandexHost : `smtp://${yandexHost}`;
		const url = new URL(hostString);
		mailHost = url.hostname || mailHost;
		mailPort = url.port ? Number(url.port) : mailPort;
		mailSecure = url.protocol === 'smtps:' || mailPort === 465 || mailSecure;
	} catch {
		mailHost = yandexHost;
		if (/465$/.test(yandexHost)) mailSecure = true;
	}
}

export const MailerConfig = {
	host: mailHost,
	port: mailPort,
	secure: mailSecure,
	auth:
		process.env.MAIL_USER && process.env.MAIL_PASS
			? { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
			: yandexLogin && yandexPassword
				? { user: yandexLogin, pass: yandexPassword }
				: undefined,
	from: process.env.MAIL_FROM || 'no_reply@etsgroup.ru',
};
