/**
 * Перенос файлов из uploads/refund-attachments/ → uploads/refund/attachments/
 * и обновление filepath в public.file (как на бэке после FileService).
 *
 * Идемпотентно:
 * - если filepath уже uploads/refund/attachments/ — пропуск;
 * - если файл уже лежит по новому пути, а старого нет — только UPDATE в БД;
 * - если старый и новый есть — считаем уже перенесённым, только выравниваем БД при расхождении.
 *
 * Обновление БД: после каждого успешного переноса на диске сразу выполняется UPDATE одной строки
 * `public.file` (не пакетом в конце). При ошибке UPDATE после переноса скрипт пытается вернуть файл на старый путь.
 *
 * Usage:
 *   node scripts/migrate-refund-attachments-folder-to-nested.js --dry-run
 *   node scripts/migrate-refund-attachments-folder-to-nested.js --env .env.production
 *   node scripts/migrate-refund-attachments-folder-to-nested.js --env .env.production --nas-root "Z:\\callrecords"
 *   node scripts/migrate-refund-attachments-folder-to-nested.js --limit 10 --dry-run
 *   node scripts/migrate-refund-attachments-folder-to-nested.js --env .env.production --log-file ./refund-path-migrate.jsonl
 */

'use strict';

const { Client } = require('pg');
const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

const OLD_PREFIX = 'uploads/refund-attachments';
const NEW_PREFIX = 'uploads/refund/attachments';

const DEFAULT_ENV_FILE = '.env.development';

const ENV_FILE = getArgValue('--env') || DEFAULT_ENV_FILE;
const DRY_RUN = process.argv.includes('--dry-run');
const LIMIT = parseOptionalIntegerArg('--limit');
const NAS_ROOT_ARG = getArgValue('--nas-root');
const LOG_FILE = getArgValue('--log-file');

loadEnv(ENV_FILE);

const DB_CONFIG = {
	host: process.env.CFG_DB_HOST || '10.0.30.14',
	user: process.env.CFG_DB_USERNAME || 'postgres',
	password: process.env.CFG_DB_PASSWORD,
	database: process.env.CFG_DB_DATABASE,
	port: parseInt(process.env.CFG_DB_PORT || '5432', 10),
};

const NAS_ROOT = (NAS_ROOT_ARG || process.env.FOLDER_NAS || '').trim();
if (!NAS_ROOT) {
	console.error('[fatal] Укажите корень NAS: переменная FOLDER_NAS в env или флаг --nas-root <путь>');
	process.exit(1);
}

function getArgValue(flag) {
	const idx = process.argv.indexOf(flag);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function parseOptionalIntegerArg(flag) {
	const raw = getArgValue(flag);
	if (!raw) return null;
	const parsed = parseInt(raw, 10);
	if (!Number.isFinite(parsed)) {
		throw new Error(`Invalid integer for ${flag}: ${raw}`);
	}
	return parsed;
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
		const value = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
		if (!(key in process.env)) {
			process.env[key] = value;
		}
	}
}

/** Относительный путь в БД → абсолютный путь на диске */
function fullPathFromRelative(baseDir, relative) {
	const parts = String(relative)
		.replace(/\\/g, '/')
		.split('/')
		.filter(Boolean);
	return path.join(baseDir, ...parts);
}

function normalizeRelativeDbPath(filepath) {
	return String(filepath || '')
		.trim()
		.replace(/\\/g, '/')
		.replace(/^\/+/, '');
}

async function fetchCandidates(client) {
	const base = `
		SELECT id, filepath, filename
		FROM public.file
		WHERE replace(filepath, chr(92), '/') LIKE $1
		ORDER BY id ASC
	`;
	const params = [`${OLD_PREFIX}/%`];
	if (LIMIT != null) {
		const { rows } = await client.query(`${base} LIMIT $2`, [...params, LIMIT]);
		return rows;
	}
	const { rows } = await client.query(base, params);
	return rows;
}

async function updateFilepath(client, id, newPath) {
	await client.query(`UPDATE public.file SET filepath = $1, updated_at = now() WHERE id = $2`, [
		newPath,
		id,
	]);
}

/** В консоль и опционально в JSONL: как в БД было → как станет (или план, если не применяется) */
function logDbBeforeAfter(params) {
	const {
		id,
		dbBefore,
		dbAfter,
		action,
		extra,
		secondLineLabel = 'станет в БД:',
		applied: appliedParam,
		dryRun = DRY_RUN,
	} = params;
	const applied = appliedParam !== undefined ? appliedParam : !dryRun;
	const mode = dryRun ? '[dry-run]' : '[apply]';
	const lines = [
		`${mode} [${action}] id=${id}`,
		`  было в БД: ${dbBefore}`,
		`  ${secondLineLabel} ${dbAfter}`,
	];
	if (extra) {
		lines.push(`  ${extra}`);
	}
	console.log(lines.join('\n'));

	if (LOG_FILE) {
		const rec = {
			ts: new Date().toISOString(),
			dryRun,
			action,
			id,
			dbBefore,
			dbAfter,
			applied,
			extra: extra || undefined,
		};
		fs.appendFileSync(LOG_FILE, `${JSON.stringify(rec)}\n`, 'utf8');
	}
}

async function moveOnDisk(src, dest) {
	await fsp.mkdir(path.dirname(dest), { recursive: true });
	try {
		await fsp.rename(src, dest);
		return 'rename';
	} catch (e) {
		if (e && e.code === 'EXDEV') {
			await fsp.copyFile(src, dest);
			await fsp.unlink(src);
			return 'copy+unlink';
		}
		throw e;
	}
}

async function main() {
	console.log(`[info] DRY_RUN=${DRY_RUN}`);
	console.log(`[info] NAS_ROOT=${NAS_ROOT}`);
	console.log(`[info] OLD_PREFIX=${OLD_PREFIX} → NEW_PREFIX=${NEW_PREFIX}`);
	if (LIMIT != null) console.log(`[info] LIMIT=${LIMIT}`);
	console.log(`[info] DB ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`);
	if (LOG_FILE) {
		console.log(`[info] append JSONL log: ${path.resolve(LOG_FILE)}`);
		if (!DRY_RUN && fs.existsSync(LOG_FILE)) {
			console.warn(`[warn] log file already exists, will append`);
		}
	}

	const client = new Client(DB_CONFIG);
	await client.connect();

	const rows = await fetchCandidates(client);
	console.log(`[info] candidates in DB: ${rows.length}`);

	let moved = 0;
	let dbOnly = 0;
	let skippedAlready = 0;
	let skippedNoSource = 0;
	let errors = 0;

	for (const row of rows) {
		const id = Number(row.id);
		const rawFp = row.filepath;
		const norm = normalizeRelativeDbPath(rawFp);

		if (norm.startsWith(`${NEW_PREFIX}/`) || norm === NEW_PREFIX) {
			console.log(
				`[skip_nested] id=${id} уже в nested-пути, БД не трогаем\n  filepath в БД: ${rawFp}`,
			);
			skippedAlready++;
			continue;
		}

		if (!norm.startsWith(`${OLD_PREFIX}/`)) {
			console.warn(`[skip] id=${id} unexpected path (query noise): ${rawFp}`);
			continue;
		}

		const suffix = norm.slice(OLD_PREFIX.length).replace(/^\//, '');
		const newRel = `${NEW_PREFIX}/${suffix}`.replace(/\\/g, '/');
		const srcAbs = fullPathFromRelative(NAS_ROOT, norm);
		const destAbs = fullPathFromRelative(NAS_ROOT, newRel);

		try {
			const srcExists = fs.existsSync(srcAbs);
			const destExists = fs.existsSync(destAbs);

			if (!srcExists && destExists) {
				logDbBeforeAfter({
					id,
					dbBefore: rawFp,
					dbAfter: newRel,
					action: 'db_only_file_already_on_disk',
					extra: `файл на диске уже есть: ${destAbs}`,
				});
				if (!DRY_RUN) {
					await updateFilepath(client, id, newRel);
				}
				dbOnly++;
				continue;
			}

			if (!srcExists && !destExists) {
				logDbBeforeAfter({
					id,
					dbBefore: rawFp,
					dbAfter: newRel,
					action: 'skip_no_file_on_disk',
					secondLineLabel: 'стало бы в БД (не применено — нет файла на NAS):',
					applied: false,
					extra: `нет ни src, ни dest; ожидали src=${srcAbs}`,
				});
				skippedNoSource++;
				continue;
			}

			if (srcExists && destExists) {
				logDbBeforeAfter({
					id,
					dbBefore: rawFp,
					dbAfter: newRel,
					action: 'both_paths_exist_update_db_remove_src',
					extra: `удаляем старый файл на диске после UPDATE: ${srcAbs}`,
				});
				console.warn(
					`[warn] id=${id} оба пути на диске заняты; оставляем dest, после UPDATE удаляем src`,
				);
				if (!DRY_RUN) {
					await updateFilepath(client, id, newRel);
					await fsp.unlink(srcAbs).catch(() => {});
				}
				moved++;
				continue;
			}

			// srcExists && !destExists — сначала диск, сразу затем UPDATE этой же строки (поштучно, не батчем).
			logDbBeforeAfter({
				id,
				dbBefore: rawFp,
				dbAfter: newRel,
				action: 'move_disk_then_update_db',
				extra: `диск: rename/copy ${srcAbs} → ${destAbs}`,
			});
			if (!DRY_RUN) {
				const how = await moveOnDisk(srcAbs, destAbs);
				try {
					await updateFilepath(client, id, newRel);
					console.log(`[ok] id=${id} disk: ${how}, БД обновлена`);
				} catch (dbErr) {
					console.error(
						`[error] id=${id} UPDATE после переноса: ${dbErr && dbErr.message ? dbErr.message : dbErr} — откат файла на старый путь`,
					);
					try {
						await moveOnDisk(destAbs, srcAbs);
						console.log(`[rollback_ok] id=${id} файл возвращён на ${srcAbs}`);
					} catch (rbErr) {
						console.error(
							`[rollback_fail] id=${id}: ${rbErr && rbErr.message ? rbErr.message : rbErr}`,
						);
					}
					throw dbErr;
				}
			}
			moved++;
		} catch (e) {
			errors++;
			console.error(`[error] id=${id}: ${e && e.message ? e.message : e}`);
		}
	}

	await client.end();

	console.log('\n[summary]');
	console.log(`  moved (or resolved duplicate on disk): ${moved}`);
	console.log(`  db_only (file already nested):        ${dbOnly}`);
	console.log(`  skipped_already_nested_in_db:        ${skippedAlready}`);
	console.log(`  skipped_no_source_file:               ${skippedNoSource}`);
	console.log(`  errors:                               ${errors}`);
	if (DRY_RUN) {
		console.log('\n[info] dry-run: no DB writes and no file moves were performed');
	}
}

main().catch(err => {
	console.error('[fatal]', err);
	process.exit(1);
});
