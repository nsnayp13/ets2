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
  CALLS = 'CALLS', // обрабатывает события звонков с астериска и мегафон
  HIT = 'HIT', // обрабатывает каждый пробой на сайте
  TELEGRAM = 'TELEGRAM',
  AVITO = 'AVITO',
  ONE_S = 'ONE_S',
  ACCOUNT = 'ACCOUNT',
}

export enum PROCESS_NAMES {
  ADD_REGISTER_TASKS = 'add-register-tasks',
  GET_NEW_TASKS = 'get-new-tasks',
  GET_PROCESS_TASKS = 'get-process-tasks',
}
