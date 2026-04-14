/**
 * Выгрузка сделок Bitrix24 из воронки (категории) по CATEGORY_ID через REST.
 *
 * Что делает:
 * - POST crm.deal.list с фильтром { CATEGORY_ID } (по умолчанию 22)
 * - постранично забирает все сделки (открытые и закрытые)
 * - в консоль — сводка (кол-во, суммы OPPORTUNITY по валютам, открытые/закрытые)
 * - всегда пишет полный JSON со всеми сделками: папка scripts/bitrix24-exports/ рядом со скриптом
 *   (имя с датой); --out ПУТЬ — записать в указанный файл; --no-save — не писать файл
 *
 * Доступ к REST (как в приложении — см. BitrixService):
 *
 * A) OAuth + БД (рекомендуется, тот же токен что у бэкенда):
 *    --auth oauth
 *    CFG_DB_HOST, CFG_DB_PORT, CFG_DB_USERNAME, CFG_DB_PASSWORD, CFG_DB_DATABASE
 *    BITRIX24_DOMAIN, BITRIX24_CLIENT_ID, BITRIX24_CLIENT_SECRET
 *    В таблице public.bitrix24_token (id=1) должны быть access/refresh (OAuth в админке).
 *
 * B) Вебхук:
 *    BITRIX24_WEBHOOK_URL=https://ВАШ.bitrix24.ru/rest/USER_ID/WEBHOOK_CODE
 *    или BITRIX24_DOMAIN + BITRIX24_WEBHOOK_SECRET (+ опционально BITRIX24_WEBHOOK_USER_ID)
 *    (BITRIX24_WEBHOOK_TOKEN — для входящих событий, не для REST.)
 *
 * Режим --auth auto (по умолчанию): если задан вебхук (URL или DOMAIN+SECRET) — вебхук;
 * иначе если есть CFG_DB_* и BITRIX24_CLIENT_ID — OAuth.
 *
 * Примеры:
 *   node scripts/bitrix24-export-deals-category.js
 *   node scripts/bitrix24-export-deals-category.js --auth oauth --env .env.production
 *   node scripts/bitrix24-export-deals-category.js --category 22 --out deals-cat-22.json
 *   node scripts/bitrix24-export-deals-category.js --no-save
 *   node scripts/bitrix24-export-deals-category.js --extra-select UF_CRM_123,UF_CRM_456
 *
 * Доп. поля: отредактируйте DEFAULT_SELECT или передайте --extra-select (через запятую).
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { Client: PgClient } = require('pg');

const DEFAULT_ENV_FILE = '.env.development';
const DEFAULT_CATEGORY_ID = 22;

/** Каталог выгрузок по умолчанию — рядом с этим скриптом */
const DEFAULT_EXPORT_DIR = path.join(__dirname, 'bitrix24-exports');

/** Базовый набор полей; при необходимости расширьте или используйте --extra-select */
const DEFAULT_SELECT = [
	'ID',
	'TITLE',
	'TYPE_ID',
	'STAGE_ID',
	'STAGE_SEMANTIC_ID',
	'CATEGORY_ID',
	'OPPORTUNITY',
	'CURRENCY_ID',
	'CLOSED',
	'DATE_CREATE',
	'DATE_MODIFY',
	'BEGINDATE',
	'CLOSEDATE',
	'ASSIGNED_BY_ID',
	'COMPANY_ID',
	'CONTACT_ID',
	'COMMENTS',
];

function getArgValue(flag) {
	const idx = process.argv.indexOf(flag);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function hasFlag(flag) {
	return process.argv.includes(flag);
}

function defaultExportFilePath(categoryId) {
	const stamp = new Date().toISOString().replace(/[:.]/g, '-');
	return path.join(DEFAULT_EXPORT_DIR, `bitrix24-deals-cat${categoryId}-${stamp}.json`);
}

function loadEnv(filePath) {
	const resolved = path.isAbsolute(filePath) ? filePath : path.resolve(process.cwd(), filePath);
	if (!fs.existsSync(resolved)) {
		console.warn(`[warn] env file not found: ${resolved}, using process.env only`);
		return;
	}
	const lines = fs.readFileSync(resolved, 'utf-8').split('\n');
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIdx = trimmed.indexOf('=');
		if (eqIdx === -1) continue;
		const key = trimmed.slice(0, eqIdx).trim();
		const value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
		if (!(key in process.env) || process.env[key] === '') {
			process.env[key] = value;
		}
	}
}

function parseCategoryId() {
	const raw = getArgValue('--category');
	if (!raw) return DEFAULT_CATEGORY_ID;
	const n = parseInt(raw, 10);
	if (!Number.isFinite(n) || n < 0) {
		throw new Error(`Invalid --category: ${raw}`);
	}
	return n;
}

function buildSelect() {
	const extra = getArgValue('--extra-select');
	const set = new Set(DEFAULT_SELECT);
	if (extra) {
		for (const f of extra.split(',')) {
			const s = f.trim();
			if (s) set.add(s);
		}
	}
	return [...set];
}

function normalizeWebhookBase(raw) {
	if (!raw || typeof raw !== 'string') return '';
	return raw.trim().replace(/\/+$/, '');
}

function normalizeBitrixDomain(raw) {
	if (!raw || typeof raw !== 'string') return '';
	let s = raw.trim().replace(/\/+$/, '');
	if (!/^https?:\/\//i.test(s)) {
		s = `https://${s}`;
	}
	return s;
}

/**
 * BITRIX24_WEBHOOK_URL ИЛИ DOMAIN + WEBHOOK_SECRET (код из «Входящий вебхук» в Bitrix).
 */
function resolveWebhookBase() {
	const direct = normalizeWebhookBase(process.env.BITRIX24_WEBHOOK_URL);
	if (direct) {
		return direct;
	}

	const domain = normalizeBitrixDomain(process.env.BITRIX24_DOMAIN);
	const secret = (
		process.env.BITRIX24_WEBHOOK_SECRET ||
		process.env.BITRIX24_REST_WEBHOOK_SECRET ||
		''
	).trim();
	const user = (
		process.env.BITRIX24_WEBHOOK_USER_ID ||
		process.env.BITRIX24_REST_USER_ID ||
		'17'
	).trim();

	if (domain && secret) {
		return `${domain}/rest/${user}/${secret}`;
	}

	return '';
}

/** @typedef {'auto' | 'oauth' | 'webhook'} AuthMode */

function parseAuthMode() {
	const raw = getArgValue('--auth');
	if (!raw) return 'auto';
	const s = String(raw).toLowerCase();
	if (s === 'auto' || s === 'oauth' || s === 'webhook') return s;
	throw new Error(`Invalid --auth: ${raw} (use auto|oauth|webhook)`);
}

function hasWebhookEnv() {
	return !!resolveWebhookBase();
}

function hasOAuthDbEnv() {
	const host = (process.env.CFG_DB_HOST || '').trim();
	const user = (process.env.CFG_DB_USERNAME || '').trim();
	const pass = (process.env.CFG_DB_PASSWORD || '').trim();
	const db = (process.env.CFG_DB_DATABASE || '').trim();
	const clientId = (process.env.BITRIX24_CLIENT_ID || '').trim();
	const clientSecret = (process.env.BITRIX24_CLIENT_SECRET || '').trim();
	const domain = (process.env.BITRIX24_DOMAIN || '').trim();
	return !!(host && user && db && clientId && clientSecret && domain);
}

/**
 * @param {AuthMode} mode
 * @returns {{ kind: 'oauth' | 'webhook' }}
 */
function resolveAuthKind(mode) {
	if (mode === 'webhook') {
		if (!hasWebhookEnv()) {
			throw new Error(
				'--auth webhook: задайте BITRIX24_WEBHOOK_URL или BITRIX24_DOMAIN + BITRIX24_WEBHOOK_SECRET',
			);
		}
		return { kind: 'webhook' };
	}
	if (mode === 'oauth') {
		if (!hasOAuthDbEnv()) {
			throw new Error(
				'--auth oauth: нужны CFG_DB_HOST, CFG_DB_PORT, CFG_DB_USERNAME, CFG_DB_PASSWORD, CFG_DB_DATABASE, BITRIX24_DOMAIN, BITRIX24_CLIENT_ID, BITRIX24_CLIENT_SECRET',
			);
		}
		return { kind: 'oauth' };
	}
	// auto
	if (hasWebhookEnv()) return { kind: 'webhook' };
	if (hasOAuthDbEnv()) return { kind: 'oauth' };
	throw new Error(
		'Не задан ни вебхук (BITRIX24_WEBHOOK_URL или DOMAIN+WEBHOOK_SECRET), ни OAuth+БД (CFG_DB_* + BITRIX24_CLIENT_* + DOMAIN). ' +
			'Укажите --auth oauth или --auth webhook либо поправьте .env.',
	);
}

function createPgClient() {
	const port = parseInt(process.env.CFG_DB_PORT || '5432', 10);
	if (!Number.isFinite(port)) {
		throw new Error(`Invalid CFG_DB_PORT: ${process.env.CFG_DB_PORT}`);
	}
	return new PgClient({
		host: process.env.CFG_DB_HOST,
		port,
		user: process.env.CFG_DB_USERNAME,
		password: process.env.CFG_DB_PASSWORD,
		database: process.env.CFG_DB_DATABASE,
	});
}

function buildOAuthMethodUrl(domain, method, token) {
	const d = (domain || '').replace(/\/$/, '');
	return `${d}/rest/${method}.json?auth=${encodeURIComponent(token)}`;
}

async function refreshOAuthTokens(client, refreshToken, bitrixDomain, clientId, clientSecret) {
	const domain = bitrixDomain.replace(/\/$/, '');
	const url = `${domain}/oauth/token/`;
	const body = new URLSearchParams({
		grant_type: 'refresh_token',
		client_id: clientId,
		client_secret: clientSecret,
		refresh_token: refreshToken,
	});
	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: body.toString(),
	});
	const text = await res.text();
	if (!res.ok) {
		throw new Error(`OAuth refresh HTTP ${res.status}: ${text}`);
	}
	let data;
	try {
		data = JSON.parse(text);
	} catch {
		throw new Error(`OAuth refresh: не JSON: ${text.slice(0, 200)}`);
	}
	if (data.error) {
		throw new Error(`OAuth refresh: ${data.error} ${data.error_description || ''}`);
	}
	return {
		access_token: data.access_token,
		refresh_token: data.refresh_token,
		expires_in: data.expires_in ?? 3600,
	};
}

async function saveTokensToDb(client, tokens, domain) {
	const expiresAt = new Date(Date.now() + (tokens.expires_in || 3600) * 1000);
	await client.query(
		`UPDATE bitrix24_token
     SET access_token = $1, refresh_token = $2, expires_at = $3, domain = $4, updated_at = NOW()
     WHERE id = 1`,
		[tokens.access_token, tokens.refresh_token, expiresAt, domain],
	);
}

/**
 * Как BitrixService.getValidAccessToken: при необходимости refresh и запись в БД.
 * @param {import('pg').Client} client
 */
async function getValidAccessTokenForScript(client) {
	const domain = normalizeBitrixDomain(process.env.BITRIX24_DOMAIN);
	const clientId = process.env.BITRIX24_CLIENT_ID;
	const clientSecret = process.env.BITRIX24_CLIENT_SECRET;

	const { rows } = await client.query(
		`SELECT access_token, refresh_token, expires_at FROM bitrix24_token WHERE id = 1`,
	);
	if (!rows.length) {
		throw new Error(
			'В bitrix24_token нет строки id=1. Пройдите OAuth в приложении (/integrations/bitrix24/oauth).',
		);
	}
	const row = rows[0];
	const expiresAt = row.expires_at instanceof Date ? row.expires_at : new Date(row.expires_at);
	const soon = new Date(Date.now() + 5 * 60 * 1000);
	if (expiresAt < soon) {
		const newTok = await refreshOAuthTokens(client, row.refresh_token, domain, clientId, clientSecret);
		await saveTokensToDb(client, newTok, domain);
		return newTok.access_token;
	}
	return row.access_token;
}

/**
 * POST к REST с OAuth (как BitrixService.restCall): при expired_token — force refresh и повтор.
 * @param {import('pg').Client} pgClient
 */
async function callBitrixOAuth(pgClient, method, params, allowRetry = true) {
	const domain = normalizeBitrixDomain(process.env.BITRIX24_DOMAIN);
	const token = await getValidAccessTokenForScript(pgClient);
	const url = buildOAuthMethodUrl(domain, method, token);
	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify(params ?? {}),
	});
	const data = await res.json();
	if (!res.ok) {
		throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
	}
	if (data.error === 'expired_token' || data.error === 'invalid_token') {
		if (!allowRetry) {
			throw new Error(`Bitrix API: ${data.error} — повтор не помог`);
		}
		const { rows } = await pgClient.query(
			`SELECT refresh_token FROM bitrix24_token WHERE id = 1`,
		);
		if (!rows.length || !rows[0].refresh_token) {
			throw new Error('Нет refresh_token для обновления');
		}
		const clientId = process.env.BITRIX24_CLIENT_ID;
		const clientSecret = process.env.BITRIX24_CLIENT_SECRET;
		const newTok = await refreshOAuthTokens(
			pgClient,
			rows[0].refresh_token,
			domain,
			clientId,
			clientSecret,
		);
		await saveTokensToDb(pgClient, newTok, domain);
		return callBitrixOAuth(pgClient, method, params, false);
	}
	if (data.error === 'insufficient_scope') {
		throw new Error(
			'INSUFFICIENT_SCOPE: переполучите токен через OAuth после расширения прав приложения Bitrix24.',
		);
	}
	if (data.error) {
		const desc = data.error_description ? ` — ${data.error_description}` : '';
		throw new Error(`Bitrix API: ${data.error}${desc}`);
	}
	return data;
}

async function callBitrix(webhookBase, method, params) {
	const url = `${webhookBase}/${method}`;
	const res = await fetch(url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
		body: JSON.stringify(params ?? {}),
	});
	const data = await res.json();
	if (!res.ok) {
		throw new Error(`HTTP ${res.status}: ${JSON.stringify(data)}`);
	}
	if (data.error) {
		const desc = data.error_description ? ` — ${data.error_description}` : '';
		throw new Error(`Bitrix API: ${data.error}${desc}`);
	}
	return data;
}

/**
 * Постраничная выборка: Bitrix отдаёт result, при наличии next — следующий start.
 * @param {(method: string, params: object) => Promise<{ result?: unknown; next?: number }>} callRest
 */
async function fetchAllDeals(callRest, categoryId, select) {
	const all = [];
	let start = 0;

	for (;;) {
		const data = await callRest('crm.deal.list', {
			filter: { CATEGORY_ID: categoryId },
			select,
			order: { ID: 'ASC' },
			start,
		});

		const batch = Array.isArray(data.result) ? data.result : [];
		all.push(...batch);

		if (data.next !== undefined && data.next !== null) {
			start = data.next;
			continue;
		}
		break;
	}

	return all;
}

function summarize(deals) {
	let openN = 0;
	let closedN = 0;
	const sums = {};

	for (const d of deals) {
		const isClosed = d.CLOSED === 'Y' || d.STAGE_SEMANTIC_ID === 'F';
		if (isClosed) closedN += 1;
		else openN += 1;

		const cur = d.CURRENCY_ID || '—';
		const amt = parseFloat(String(d.OPPORTUNITY ?? '0').replace(',', '.')) || 0;
		if (!sums[cur]) sums[cur] = { open: 0, closed: 0, total: 0 };
		sums[cur].total += amt;
		if (isClosed) sums[cur].closed += amt;
		else sums[cur].open += amt;
	}

	return { openN, closedN, sums };
}

function printSummary(categoryId, deals, summary) {
	console.log('');
	console.log(`Bitrix24 — сделки, CATEGORY_ID=${categoryId}`);
	console.log(`Всего записей: ${deals.length}`);
	console.log(`Открытых (по CLOSED/STAGE_SEMANTIC_ID): ${summary.openN}`);
	console.log(`Закрытых: ${summary.closedN}`);
	console.log('');
	console.log('Суммы OPPORTUNITY по валютам (открытые / закрытые / всего):');
	for (const [cur, s] of Object.entries(summary.sums)) {
		console.log(
			`  ${cur}: открытые=${s.open.toFixed(2)} | закрытые=${s.closed.toFixed(2)} | всего=${s.total.toFixed(2)}`,
		);
	}
	console.log('');
}

async function main() {
	const envFile = getArgValue('--env') || DEFAULT_ENV_FILE;
	loadEnv(envFile);

	const authMode = parseAuthMode();
	let authKind;
	try {
		authKind = resolveAuthKind(authMode);
	} catch (e) {
		console.error(e.message || e);
		process.exit(1);
	}

	const categoryId = parseCategoryId();
	const select = buildSelect();
	const outPathArg = getArgValue('--out');
	const skipFile = hasFlag('--no-save');

	/** @type {(method: string, params: object) => Promise<{ result?: unknown; next?: number }>} */
	let callRest;
	/** @type {import('pg').Client | null} */
	let pgClient = null;

	if (authKind.kind === 'webhook') {
		const webhookBase = resolveWebhookBase();
		console.log(`REST: вебхук ${webhookBase.replace(/\/[^/]+\/[^/]+$/, '/…/…')}`);
		callRest = (method, params) => callBitrix(webhookBase, method, params);
	} else {
		pgClient = createPgClient();
		await pgClient.connect();
		console.log(
			`REST: OAuth (таблица bitrix24_token, домен ${normalizeBitrixDomain(process.env.BITRIX24_DOMAIN)})`,
		);
		callRest = (method, params) => callBitrixOAuth(pgClient, method, params);
	}

	console.log(`Категория: ${categoryId}, полей в select: ${select.length}`);

	let deals;
	try {
		deals = await fetchAllDeals(callRest, categoryId, select);
	} finally {
		if (pgClient) {
			await pgClient.end().catch(() => {});
		}
	}
	const summary = summarize(deals);
	printSummary(categoryId, deals, summary);

	if (!skipFile) {
		const resolved = outPathArg
			? path.isAbsolute(outPathArg)
				? outPathArg
				: path.resolve(process.cwd(), outPathArg)
			: defaultExportFilePath(categoryId);
		const dir = path.dirname(resolved);
		fs.mkdirSync(dir, { recursive: true });
		const payload = {
			exportedAt: new Date().toISOString(),
			categoryId,
			select,
			count: deals.length,
			summary,
			deals,
		};
		fs.writeFileSync(resolved, JSON.stringify(payload, null, 2), 'utf-8');
		console.log(`JSON (все ${deals.length} сделок): ${resolved}`);
	}
}

main().catch(err => {
	console.error(err);
	process.exit(1);
});
