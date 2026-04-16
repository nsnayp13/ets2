/**
 * Миграция legacy `refund_brand_documents` → `public.file` + `refund_brand_responsible.file_ids`
 * (файлы в `nas/uploads/refund-settings/`, как в FileService.subFolder `refund-settings`).
 *
 * Порядок получения байтов (как migrate-loyalty-images.js):
 * 1) `filepath` начинается с `http` → GET по этому URL
 * 2) иначе читаем локально: `{FOLDER_NAS}/{filepath}` (без ведущего `/`)
 * 3) если файла нет на диске → скачиваем с siteapi: `{MEDIA_URL}{filepath}` (path со слэшем или без)
 *
 * Легаси **siteapi** (`C:\Users\nc\node\siteapi`): сущность `RefundBrandDocuments` — только
 * `filename`, `ext`, `refund_brand_responsible` (колонки filepath в Doctrine нет). Файлы пишутся в
 * `public/refund_docs/` (`RefundService` uploadDir). В БД в `filename` лежит имя файла на диске
 * (как после base64_to_file: имя без расширения + extension из фронта).
 *
 * Если позже добавляли `filepath` / `file_path` (монорепо), они имеют приоритет; иначе путь
 * собирается как `public/refund_docs/{filename}` (+ ext при необходимости), см. `RefundBrandDocumentService.findAllRaw`.
 *
 * Далее:
 * - на диск кладём файл только как **`{uuid}{расширение}`** — без человекочитаемого basename
 * - INSERT в `public.file`: **filename** = display name (оригинальное имя для пользователя),
 *   **filepath** = `uploads/refund-settings/{uuid}{.ext}` — где лежит реальный байтовый файл
 * - добавляем id в `refund_brand_responsible.file_ids` (без дубля, если id уже есть)
 * - опционально DELETE legacy-строки (DELETE_LEGACY_ROWS)
 *
 * По умолчанию подхватывается `.env.production` (прод). Для dev:
 *   node scripts/migrate-refund-brand-documents.js --env .env.development
 *
 * Dry-run (только чтение БД + логи, без HTTP-скачиваний, без записи файлов и без DDL/DML):
 *   node scripts/migrate-refund-brand-documents.js --dry-run
 * или: REFUND_MIGRATION_DRY_RUN=1 node scripts/migrate-refund-brand-documents.js
 */

'use strict';

const { Client } = require('pg');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { randomUUID } = require('crypto');

const ENV_FILE = process.argv.includes('--env')
	? process.argv[process.argv.indexOf('--env') + 1]
	: '.env.production';

loadEnv(ENV_FILE);

const DRY_RUN =
	process.argv.includes('--dry-run') || process.env.REFUND_MIGRATION_DRY_RUN === '1';

const DB_CONFIG = {
	host: process.env.CFG_DB_HOST || '10.0.30.14',
	user: process.env.CFG_DB_USERNAME || 'postgres',
	password: process.env.CFG_DB_PASSWORD,
	database: process.env.CFG_DB_DATABASE,
	port: parseInt(process.env.CFG_DB_PORT || '5432', 10),
};

/** База для относительных путей из legacy (siteapi), как в migrate-loyalty-images.js */
const MEDIA_BASE_URL = (process.env.MEDIA_URL || 'https://siteapi.etsgroup.ru').replace(/\/$/, '');
const NAS_FOLDER = process.env.FOLDER_NAS || 'nas';
const UPLOAD_SUBDIR = 'uploads/refund-settings';
const UPLOAD_DIR = path.join(NAS_FOLDER, UPLOAD_SUBDIR);

/** После успешной миграции строки удалять из `refund_brand_documents` */
const DELETE_LEGACY_ROWS = process.env.REFUND_MIGRATION_DELETE_LEGACY === '1';

/** Явный путь в БД (новый монорепо / миграции), без конструирования siteapi */
function legacyFilePath(row) {
	const p = row.filepath ?? row.file_path ?? row.filePath;
	return p != null ? String(p).trim() : '';
}

/** Имя файла на диске как в siteapi `RefundService::uploadFile` + etsgroup9 `refund.service.ts` */
function legacySiteapiDiskBasename(row) {
	const fn = row.filename ?? row.file_name;
	if (fn == null || String(fn).trim() === '') {
		return '';
	}
	let base = String(fn).trim();
	const extRaw = row.ext != null ? String(row.ext).trim() : '';
	if (extRaw && !/\.[a-zA-Z0-9]{1,8}$/.test(base)) {
		base = base + (extRaw.startsWith('.') ? extRaw : `.${extRaw}`);
	}
	return base;
}

/** Строка для логов/resolve: явный filepath или `public/refund_docs/{basename}` */
function legacyEffectivePath(row) {
	const explicit = legacyFilePath(row);
	if (explicit) {
		return explicit;
	}
	const b = legacySiteapiDiskBasename(row);
	return b ? `public/refund_docs/${b}` : '';
}

function legacyRowEligible(row) {
	return legacyFilePath(row) !== '' || legacySiteapiDiskBasename(row) !== '';
}

function legacyFileName(row, rawPath) {
	const n = row.filename ?? row.file_name;
	if (n != null && String(n).trim() !== '') return String(n).trim();
	return path.basename(rawPath) || 'file.bin';
}

function legacyResponsibleId(row) {
	const v = row.refund_brand_responsible ?? row.refund_brand_responsible_id;
	return v != null ? Number(v) : NaN;
}

function loadEnv(filePath) {
	if (!fs.existsSync(filePath)) {
		console.warn(`[warn] env file not found: ${filePath}, using process.env`);
		return;
	}
	const lines = fs.readFileSync(filePath, 'utf-8').split('\n');
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIdx = trimmed.indexOf('=');
		if (eqIdx === -1) continue;
		const key = trimmed.slice(0, eqIdx).trim();
		const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
		if (!(key in process.env)) {
			process.env[key] = val;
		}
	}
}

function downloadFile(url) {
	return new Promise((resolve, reject) => {
		const parsed = new URL(url);
		const transport = parsed.protocol === 'https:' ? https : http;

		transport
			.get(url, { rejectUnauthorized: false }, res => {
				if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
					const loc = res.headers.location;
					const nextUrl = /^https?:\/\//i.test(loc) ? loc : new URL(loc, url).href;
					return downloadFile(nextUrl).then(resolve).catch(reject);
				}
				if (res.statusCode !== 200) {
					return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
				}
				const contentType = res.headers['content-type'] || 'application/octet-stream';
				const mimeType = contentType.split(';')[0].trim();
				const chunks = [];
				res.on('data', chunk => chunks.push(chunk));
				res.on('end', () => resolve({ buffer: Buffer.concat(chunks), mimeType }));
				res.on('error', reject);
			})
			.on('error', reject);
	});
}

function guessMime(ext) {
	const e = (ext || '').toLowerCase();
	const map = {
		'.pdf': 'application/pdf',
		'.doc': 'application/msword',
		'.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'.txt': 'text/plain',
	};
	return map[e] || 'application/octet-stream';
}

/**
 * Имя файла на NAS: только UUID + расширение из оригинала (человекочитаемое имя не входит в путь).
 */
function buildPhysicalDiskBasename(legacyOriginalBasename) {
	const base = String(legacyOriginalBasename || 'file.bin').trim() || 'file.bin';
	const ext = path.extname(base);
	const finalExt = ext && /^\.[a-zA-Z0-9]{1,12}$/.test(ext) ? ext : '.bin';
	return `${randomUUID()}${finalExt}`;
}

/** Имя для колонки public.file.filename (оригинал для пользователя), varchar(255) */
function dbOriginalFilename(legacyOriginalBasename) {
	const s = String(legacyOriginalBasename || 'file.bin').trim() || 'file.bin';
	return s.length > 255 ? s.slice(0, 255) : s;
}

/**
 * План разрешения источника без сети и без чтения больших файлов (для dry-run).
 * Локально: только fs.existsSync / stat размер.
 */
function planResolveSource(rawPath, originalName) {
	const trimmed = String(rawPath || '').trim();
	if (!trimmed) {
		return { error: 'empty filepath' };
	}
	const mimeGuess = guessMime(path.extname(originalName));

	if (/^https?:\/\//i.test(trimmed)) {
		return { strategy: 'http', url: trimmed, mimeGuess };
	}

	const rel = trimmed.replace(/\\/g, '/').replace(/^\//, '');
	const localPath = path.isAbsolute(trimmed) ? trimmed : path.join(NAS_FOLDER, rel);

	if (fs.existsSync(localPath)) {
		let localSizeBytes = 0;
		try {
			localSizeBytes = fs.statSync(localPath).size;
		} catch {
			/* ignore */
		}
		return { strategy: 'local', localPath, localSizeBytes, mimeGuess };
	}

	const mediaUrl = `${MEDIA_BASE_URL}/${rel}`;
	return { strategy: 'siteapi', url: mediaUrl, wouldTryLocalFirst: localPath, mimeGuess };
}

/**
 * Dry-run / реальная загрузка: сначала явный filepath; иначе легаси siteapi `public/refund_docs/{basename}`.
 */
function planResolveRefundDocument(row, originalName) {
	const explicit = legacyFilePath(row);
	if (explicit) {
		return planResolveSource(explicit, originalName);
	}
	const basename = legacySiteapiDiskBasename(row);
	if (!basename) {
		return { error: 'нет filepath/file_path и нет filename' };
	}
	const mimeGuess = guessMime(path.extname(basename));
	const localCandidates = [
		path.join(NAS_FOLDER, 'public/refund_docs', basename),
		path.join(NAS_FOLDER, 'refund_docs', basename),
		path.join(NAS_FOLDER, 'media/refund-brand-documents', basename),
	];
	for (const p of localCandidates) {
		if (fs.existsSync(p)) {
			let localSizeBytes = 0;
			try {
				localSizeBytes = fs.statSync(p).size;
			} catch {
				/* ignore */
			}
			return {
				strategy: 'local',
				localPath: p,
				localSizeBytes,
				mimeGuess,
				legacySiteapiBasename: basename,
			};
		}
	}
	const url = `${MEDIA_BASE_URL}/refund_docs/${encodeURIComponent(basename)}`;
	return {
		strategy: 'siteapi',
		url,
		mimeGuess,
		legacySiteapiBasename: basename,
		localCandidatesTried: localCandidates,
	};
}

async function resolveRefundDocumentBuffer(row, originalName) {
	const explicit = legacyFilePath(row);
	if (explicit) {
		return resolveFileBuffer(explicit, originalName);
	}
	const basename = legacySiteapiDiskBasename(row);
	if (!basename) {
		throw new Error('нет filepath и нет filename');
	}
	const fallbackMime = guessMime(path.extname(basename));
	const localCandidates = [
		path.join(NAS_FOLDER, 'public/refund_docs', basename),
		path.join(NAS_FOLDER, 'refund_docs', basename),
		path.join(NAS_FOLDER, 'media/refund-brand-documents', basename),
	];
	for (const p of localCandidates) {
		if (fs.existsSync(p)) {
			console.log(`  [local] ${p}`);
			return { buffer: fs.readFileSync(p), mimeType: fallbackMime };
		}
	}
	const url = `${MEDIA_BASE_URL}/refund_docs/${encodeURIComponent(basename)}`;
	console.log(`  [download siteapi refund_docs] ${url}`);
	const { buffer, mimeType } = await downloadFile(url);
	return { buffer, mimeType: mimeType || fallbackMime };
}

/**
 * Байты файла: локально из NAS или скачивание с siteapi по относительному path.
 * @param {string} rawPath — значение legacy `filepath`
 * @param {string} originalName — для guess mime по расширению
 */
async function resolveFileBuffer(rawPath, originalName) {
	const trimmed = String(rawPath || '').trim();
	if (!trimmed) {
		throw new Error('empty filepath');
	}

	let fallbackMime = guessMime(path.extname(originalName));

	if (/^https?:\/\//i.test(trimmed)) {
		console.log(`  [download] ${trimmed}`);
		const { buffer, mimeType } = await downloadFile(trimmed);
		return { buffer, mimeType: mimeType || fallbackMime };
	}

	const rel = trimmed.replace(/\\/g, '/').replace(/^\//, '');
	const localPath = path.isAbsolute(trimmed)
		? trimmed
		: path.join(NAS_FOLDER, rel);

	if (fs.existsSync(localPath)) {
		console.log(`  [local] ${localPath}`);
		return { buffer: fs.readFileSync(localPath), mimeType: fallbackMime };
	}

	const mediaUrl = `${MEDIA_BASE_URL}/${rel}`;
	console.log(`  [download siteapi] ${mediaUrl}`);
	const { buffer, mimeType } = await downloadFile(mediaUrl);
	return { buffer, mimeType: mimeType || fallbackMime };
}

async function main() {
	if (DRY_RUN) {
		console.log('[DRY-RUN] включён: не выполняются DDL/DML, нет HTTP-загрузок и записи файлов на диск');
	}

	console.log(`[info] DB ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`);
	const client = new Client(DB_CONFIG);
	await client.connect();
	console.log('[info] connected');

	if (!DRY_RUN) {
		fs.mkdirSync(UPLOAD_DIR, { recursive: true });
		console.log(`[info] upload dir: ${UPLOAD_DIR}`);
	} else {
		console.log(`[dry-run] целевой каталог (без создания): ${UPLOAD_DIR}`);
	}

	try {
		if (!DRY_RUN) {
			await client.query(`
				ALTER TABLE public.refund_brand_documents
				ADD COLUMN IF NOT EXISTS filepath varchar(500) NULL
			`);
			console.log('[info] ensured column refund_brand_documents.filepath exists (если ещё не было)');
		} else {
			console.log(
				'[dry-run] пропуск DDL: ALTER TABLE ... ADD COLUMN filepath (выполнится при реальном запуске)',
			);
		}

		const { rows: allRows } = await client.query(`
			SELECT * FROM public.refund_brand_documents
			ORDER BY id
		`);

		const legacy = allRows.filter(legacyRowEligible);

		if (legacy.length === 0) {
			console.log(
				`[info] в таблице ${allRows.length} строк(и); нет ни filepath/file_path, ни filename для легаси siteapi — переносить нечего`,
			);
			return;
		}

		console.log(
			`[info] строк к миграции (явный путь или siteapi public/refund_docs по filename+ext): ${legacy.length}`,
		);
		console.log(`[info] MEDIA_URL (siteapi) = ${MEDIA_BASE_URL}`);

		if (DRY_RUN && allRows.length > 0) {
			console.log('\n[dry-run] снимок строк таблицы (кратко):');
			for (const r of allRows) {
				const eff = legacyEffectivePath(r);
				const rid = legacyResponsibleId(r);
				const base = legacySiteapiDiskBasename(r);
				console.log(
					`  id=${r.id} responsible=${Number.isFinite(rid) ? rid : '?'} explicitPath="${legacyFilePath(r) || '(пусто)'}" siteapiBasename="${base || '(нет)'}" effective="${eff || '(нет)'}"`,
				);
			}
			console.log('');
		}

		let ok = 0;
		let skipped = 0;

		for (const row of legacy) {
			const legacyId = row.id;
			const responsibleId = legacyResponsibleId(row);
			if (!Number.isFinite(responsibleId)) {
				console.error(`  [skip] legacy id=${legacyId}: bad refund_brand_responsible`);
				skipped++;
				continue;
			}
			const rawPath = legacyEffectivePath(row);
			/** Оригинальное имя файла (как в легаси / для БД), путь на диске — отдельно, уникальный */
			const originalDisplayName =
				legacySiteapiDiskBasename(row) ||
				legacyFileName(row, rawPath) ||
				path.basename(rawPath) ||
				'file.bin';
			const fileFilenameForDb = dbOriginalFilename(originalDisplayName);
			const generatedDiskName = buildPhysicalDiskBasename(originalDisplayName);
			const destPath = path.join(UPLOAD_DIR, generatedDiskName);
			const relativeFilepath = `${UPLOAD_SUBDIR}/${generatedDiskName}`.replace(/\\/g, '/');

			if (DRY_RUN) {
				const plan = planResolveRefundDocument(row, originalDisplayName);
				console.log(`\n  [dry-run] ─── legacy row id=${legacyId} responsible=${responsibleId} ───`);
				console.log(`  [dry-run] effective path (лог): ${rawPath}`);
				console.log(
					`  [dry-run] оригинал для БД (filename): ${JSON.stringify(fileFilenameForDb)}; на диске: ${JSON.stringify(generatedDiskName)}`,
				);
				if (plan.error) {
					console.error(`  [dry-run] ошибка плана: ${plan.error}`);
					skipped++;
					continue;
				}
				if (plan.legacySiteapiBasename) {
					console.log(`  [dry-run] легаси siteapi basename: ${plan.legacySiteapiBasename}`);
				}
				if (plan.strategy === 'http') {
					console.log(`  [dry-run] источник: HTTP GET (без запроса) → ${plan.url}`);
				} else if (plan.strategy === 'local') {
					console.log(
						`  [dry-run] источник: локальный файл ${plan.localPath} (${plan.localSizeBytes} bytes)`,
					);
				} else {
					console.log(`  [dry-run] локально не найден, был бы HTTP GET → ${plan.url}`);
					if (plan.localCandidatesTried) {
						console.log(`  [dry-run] проверены пути: ${plan.localCandidatesTried.join(' | ')}`);
					}
				}
				console.log(`  [dry-run] mime (guess): ${plan.mimeGuess}`);
				console.log(`  [dry-run] запись на диск (не выполняется): ${destPath}`);
				console.log(
					`  [dry-run] INSERT public.file: filename=${JSON.stringify(fileFilenameForDb)} filepath=${JSON.stringify(relativeFilepath)} mime_type=<guess>`,
				);
				console.log(
					`  [dry-run] UPDATE refund_brand_responsible SET file_ids = array_append(..., <new_file_id>) WHERE id=${responsibleId}`,
				);
				if (DELETE_LEGACY_ROWS) {
					console.log(
						`  [dry-run] DELETE refund_brand_documents WHERE id=${legacyId} (REFUND_MIGRATION_DELETE_LEGACY=1)`,
					);
				}
				ok++;
				continue;
			}

			let buffer;
			let mimeType;

			try {
				({ buffer, mimeType } = await resolveRefundDocumentBuffer(row, originalDisplayName));
			} catch (err) {
				console.error(`  [error] id=${legacyId}: ${err.message}`);
				skipped++;
				continue;
			}

			const { rows: dup } = await client.query(
				`SELECT id FROM public.file WHERE filepath = $1 LIMIT 1`,
				[relativeFilepath],
			);
			if (dup.length > 0) {
				console.log(`  [skip] duplicate filepath in file: ${relativeFilepath}`);
				skipped++;
				continue;
			}

			fs.writeFileSync(destPath, buffer);

			const { rows: inserted } = await client.query(
				`INSERT INTO public.file (filename, filepath, mime_type, saved, created_at)
				 VALUES ($1, $2, $3, false, now())
				 RETURNING id`,
				[fileFilenameForDb, relativeFilepath, mimeType],
			);
			const newFileId = inserted[0].id;

			await client.query(
				`UPDATE public.refund_brand_responsible
				 SET file_ids = CASE
				   WHEN $1::int = ANY(COALESCE(file_ids, '{}')) THEN file_ids
				   ELSE array_append(COALESCE(file_ids, '{}'::int[]), $1::int)
				 END
				 WHERE id = $2`,
				[newFileId, responsibleId],
			);

			if (DELETE_LEGACY_ROWS) {
				await client.query(`DELETE FROM public.refund_brand_documents WHERE id = $1`, [legacyId]);
			}

			console.log(`  [ok] legacy id=${legacyId} → file.id=${newFileId} responsible=${responsibleId}`);
			ok++;
		}

		console.log('\n[done]' + (DRY_RUN ? ' (dry-run)' : ''));
		console.log(`  ${DRY_RUN ? 'would migrate' : 'migrated'}: ${ok}`);
		console.log(`  skipped/errors: ${skipped}`);
		if (!DRY_RUN && !DELETE_LEGACY_ROWS) {
			console.log(
				'[hint] set REFUND_MIGRATION_DELETE_LEGACY=1 to remove migrated rows from refund_brand_documents',
			);
		}
		if (DRY_RUN) {
			console.log('[hint] уберите --dry-run / REFUND_MIGRATION_DRY_RUN для реального запуска');
		}
	} finally {
		await client.end();
	}
}

main().catch(err => {
	console.error('[fatal]', err);
	process.exit(1);
});
