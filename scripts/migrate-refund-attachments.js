/**
 * Migrate legacy refund chat attachments for all refund requests.
 *
 * What it does:
 * - reads legacy attachments from public.refund_request_chat_message_attachments
 * - downloads files from https://siteapi.etsgroup.ru
 * - saves them to Z:\callrecords\uploads\refund\attachments (единый каталог с сайтом)
 * - creates rows in public.file
 * - appends created file ids to public.refund_request_chat_messages.file_ids
 *
 * What it never does:
 * - does not delete legacy attachments
 * - does not delete physical files
 * - does not clear existing file_ids
 *
 * Usage:
 *   node scripts/migrate-refund-attachments.js
 *   node scripts/migrate-refund-attachments.js
 *   node scripts/migrate-refund-attachments.js --created-from 2025-01-01
 *   node scripts/migrate-refund-attachments.js --refund-id 6853
 *   node scripts/migrate-refund-attachments.js --env .env.production
 *   node scripts/migrate-refund-attachments.js --target-dir "Z:\\callrecords\\uploads\\refund\\attachments"
 */

'use strict';

const { Client } = require('pg');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const DEFAULT_ENV_FILE = '.env.development';
const DEFAULT_BASE_URL = 'https://siteapi.etsgroup.ru';
const DEFAULT_TARGET_DIR = 'Z:\\callrecords\\uploads\\refund\\attachments';
const FILEPATH_PREFIX = 'uploads/refund/attachments';

const ENV_FILE = getArgValue('--env') || DEFAULT_ENV_FILE;
const REFUND_ID = parseOptionalIntegerArg('--refund-id');
const CREATED_FROM = parseOptionalDateArg('--created-from');
const TARGET_DIR = getArgValue('--target-dir') || DEFAULT_TARGET_DIR;

loadEnv(ENV_FILE);

const BASE_URL = (getArgValue('--base-url') || process.env.MEDIA_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

const DB_CONFIG = {
	host: process.env.CFG_DB_HOST || '10.0.30.14',
	user: process.env.CFG_DB_USERNAME || 'postgres',
	password: process.env.CFG_DB_PASSWORD,
	database: process.env.CFG_DB_DATABASE,
	port: parseInt(process.env.CFG_DB_PORT || '5432', 10),
};

function getArgValue(flag) {
	const idx = process.argv.indexOf(flag);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

function parseIntegerArg(flag, fallback) {
	const raw = getArgValue(flag);
	if (!raw) return fallback;
	const parsed = parseInt(raw, 10);
	if (!Number.isFinite(parsed)) {
		throw new Error(`Invalid integer for ${flag}: ${raw}`);
	}
	return parsed;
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

function parseOptionalDateArg(flag) {
	const raw = getArgValue(flag);
	if (!raw) return null;
	const normalized = String(raw).trim();
	if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
		throw new Error(`Invalid date for ${flag}: ${raw}. Expected YYYY-MM-DD`);
	}
	return normalized;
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

function normalizeLegacyPath(filepath) {
	if (!filepath) return '';
	let normalized = String(filepath).trim();
	if (!normalized.startsWith('/')) {
		normalized = `/${normalized}`;
	}
	if (normalized.startsWith('/public/')) {
		normalized = normalized.slice('/public'.length);
	}
	return normalized;
}

function buildSourceUrl(filepath) {
	const normalizedPath = normalizeLegacyPath(filepath);
	if (/^https?:\/\//i.test(normalizedPath)) {
		return normalizedPath;
	}
	return `${BASE_URL}${normalizedPath}`;
}

function sanitizeFilename(name) {
	return String(name || '')
		.replace(/[^\p{L}\p{N}._ -]/gu, '_')
		.trim();
}

function guessSavedFilename(legacyPath, originalName, attachmentId) {
	const normalizedPath = normalizeLegacyPath(legacyPath);
	const basenameFromPath = path.basename(normalizedPath).split('?')[0];
	if (basenameFromPath) {
		return sanitizeFilename(basenameFromPath);
	}

	const sanitizedOriginal = sanitizeFilename(originalName);
	const ext = path.extname(sanitizedOriginal);
	if (sanitizedOriginal) {
		return `attachment_${attachmentId}${ext}`;
	}

	return `attachment_${attachmentId}.bin`;
}

function guessMimeTypeFromName(filename) {
	const ext = path.extname(filename).toLowerCase();
	const map = {
		'.jpg': 'image/jpeg',
		'.jpeg': 'image/jpeg',
		'.png': 'image/png',
		'.gif': 'image/gif',
		'.webp': 'image/webp',
		'.svg': 'image/svg+xml',
		'.pdf': 'application/pdf',
		'.doc': 'application/msword',
		'.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
		'.xls': 'application/vnd.ms-excel',
		'.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		'.txt': 'text/plain',
	};
	return map[ext] || 'application/octet-stream';
}

function downloadFile(url) {
	return new Promise((resolve, reject) => {
		const parsed = new URL(url);
		const transport = parsed.protocol === 'https:' ? https : http;

		transport
			.get(url, { rejectUnauthorized: false }, (res) => {
				if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
					const redirectUrl = new URL(res.headers.location, url).toString();
					return downloadFile(redirectUrl).then(resolve).catch(reject);
				}

				if (res.statusCode !== 200) {
					return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
				}

				const contentType = String(res.headers['content-type'] || 'application/octet-stream');
				const mimeType = contentType.split(';')[0].trim() || 'application/octet-stream';
				const chunks = [];

				res.on('data', chunk => chunks.push(chunk));
				res.on('end', () => resolve({ buffer: Buffer.concat(chunks), mimeType }));
				res.on('error', reject);
			})
			.on('error', reject);
	});
}

function toPgIntArray(ids) {
	if (!ids.length) return null;
	return `{${ids.join(',')}}`;
}

function groupAttachmentsByRefund(rows) {
	const grouped = new Map();
	for (const row of rows) {
		const refundRequestId = Number(row.refund_request_id);
		if (!grouped.has(refundRequestId)) {
			grouped.set(refundRequestId, []);
		}
		grouped.get(refundRequestId).push(row);
	}
	return grouped;
}

async function fetchLegacyAttachments(client, createdFrom, refundId = null) {
	const params = [];
	const whereClauses = [];

	if (createdFrom != null) {
		params.push(createdFrom);
		whereClauses.push(`rr.date_create >= $${params.length}::date`);
	}
	if (refundId != null) {
		params.push(refundId);
		whereClauses.push(`rr.id = $${params.length}`);
	}
	const whereSql = whereClauses.length ? `WHERE ${whereClauses.join(' AND ')}` : '';

	const { rows } = await client.query(
		`
			SELECT
				rr.id AS refund_request_id,
				rr.status_id AS refund_status_id,
				msg.id AS message_id,
				msg.file_ids AS current_file_ids,
				att.id AS attachment_id,
				att.filename AS legacy_filename,
				att.filepath AS legacy_filepath
			FROM public.refund_request rr
			INNER JOIN public.refund_request_chat_messages msg
				ON msg.refund_request_id = rr.id
			INNER JOIN public.refund_request_chat_message_attachments att
				ON att.refund_request_message_id = msg.id
			${whereSql}
			ORDER BY rr.id, msg.id, att.id
		`,
		params,
	);

	return rows;
}

async function findFileByFilepath(client, filepath) {
	const { rows } = await client.query(
		`SELECT id FROM public.file WHERE filepath = $1 ORDER BY id ASC LIMIT 1`,
		[filepath],
	);
	return rows[0] || null;
}

async function insertFileEntity(client, filename, filepathValue, mimeType) {
	const { rows } = await client.query(
		`
			INSERT INTO public.file (filename, filepath, mime_type, saved, created_at)
			VALUES ($1, $2, $3, true, now())
			RETURNING id
		`,
		[filename, filepathValue, mimeType],
	);

	return rows[0].id;
}

async function updateMessageFileIds(client, messageId, nextIds) {
	await client.query(
		`UPDATE public.refund_request_chat_messages SET file_ids = $1 WHERE id = $2`,
		[toPgIntArray(nextIds), messageId],
	);
}

async function main() {
	if (CREATED_FROM != null) {
		console.log(`[info] refund_created_from=${CREATED_FROM}`);
	} else {
		console.log('[info] refund_created_from=all');
	}
	if (REFUND_ID != null) {
		console.log(`[info] refund_request_id filter=${REFUND_ID}`);
	}
	console.log(`[info] source base url=${BASE_URL}`);
	console.log(`[info] target dir=${TARGET_DIR}`);
	console.log(`[info] connecting to DB ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`);

	const client = new Client(DB_CONFIG);
	await client.connect();
	console.log('[info] connected to DB');

	fs.mkdirSync(TARGET_DIR, { recursive: true });

	try {
		const attachments = await fetchLegacyAttachments(client, CREATED_FROM, REFUND_ID);

		if (!attachments.length) {
			console.log('[info] no legacy attachments found for matching refunds');
			return;
		}

		const attachmentsByRefund = groupAttachmentsByRefund(attachments);
		const refundIds = Array.from(attachmentsByRefund.keys());
		console.log(
			`[info] found ${attachments.length} legacy attachment(s) in ${refundIds.length} refund(s)`,
		);

		let downloadedCount = 0;
		let reusedFileCount = 0;
		let updatedMessageCount = 0;
		let skippedCount = 0;

		for (let refundIndex = 0; refundIndex < refundIds.length; refundIndex++) {
			const refundRequestId = refundIds[refundIndex];
			const refundRows = attachmentsByRefund.get(refundRequestId) || [];
			const remainingRefunds = refundIds.length - refundIndex - 1;
			const processedByMessage = new Map();
			console.log(
				`\n[refund_progress] ${refundIndex + 1}/${refundIds.length} refund=${refundRequestId}, attachments=${refundRows.length}, remaining=${remainingRefunds}`,
			);

			for (const row of refundRows) {
				const messageId = Number(row.message_id);
				const attachmentId = Number(row.attachment_id);
				const legacyFilename = row.legacy_filename || '';
				const legacyFilepath = row.legacy_filepath || '';
				const sourceUrl = buildSourceUrl(legacyFilepath);
				const savedFilename = guessSavedFilename(legacyFilepath, legacyFilename, attachmentId);
				const relativeFilepath = `${FILEPATH_PREFIX}/${savedFilename}`.replace(/\\/g, '/');
				const targetPath = path.join(TARGET_DIR, savedFilename);

				let fileId;
				const existingFile = await findFileByFilepath(client, relativeFilepath);

				if (existingFile) {
					fileId = Number(existingFile.id);
					reusedFileCount++;
					if (!fs.existsSync(targetPath)) {
						try {
							console.log(`[download_missing_file] ${sourceUrl}`);
							const { buffer } = await downloadFile(sourceUrl);
							fs.writeFileSync(targetPath, buffer);
							downloadedCount++;
						} catch (error) {
							console.error(
								`[error] failed to restore physical file for refund=${refundRequestId} attachment=${attachmentId} from ${sourceUrl}: ${error.message}`,
							);
							skippedCount++;
							continue;
						}
					}
					console.log(
						`[reuse] refund=${refundRequestId} message=${messageId} attachment=${attachmentId} file_id=${fileId} filepath=${relativeFilepath}`,
					);
				} else {
					if (fs.existsSync(targetPath)) {
						const effectiveMimeType = guessMimeTypeFromName(savedFilename);
						fileId = await insertFileEntity(
							client,
							legacyFilename || savedFilename,
							relativeFilepath,
							effectiveMimeType,
						);
						console.log(
							`[reuse_disk] refund=${refundRequestId} message=${messageId} attachment=${attachmentId} file_id=${fileId} path=${relativeFilepath}`,
						);
					} else {
						let buffer;
						let mimeType;

						try {
							console.log(`[download] ${sourceUrl}`);
							({ buffer, mimeType } = await downloadFile(sourceUrl));
						} catch (error) {
							console.error(
								`[error] failed to download refund=${refundRequestId} attachment=${attachmentId} from ${sourceUrl}: ${error.message}`,
							);
							skippedCount++;
							continue;
						}

						const effectiveMimeType =
							mimeType && mimeType !== 'application/octet-stream'
								? mimeType
								: guessMimeTypeFromName(savedFilename);

						fs.writeFileSync(targetPath, buffer);
						fileId = await insertFileEntity(
							client,
							legacyFilename || savedFilename,
							relativeFilepath,
							effectiveMimeType,
						);

						downloadedCount++;
						console.log(
							`[saved] refund=${refundRequestId} message=${messageId} attachment=${attachmentId} file_id=${fileId} path=${relativeFilepath}`,
						);
					}
				}

				const currentIds = Array.isArray(row.current_file_ids)
					? row.current_file_ids.map(Number).filter(Number.isFinite)
					: [];
				const cachedIds = processedByMessage.get(messageId) || currentIds;
				const nextIds = Array.from(new Set([...cachedIds, fileId]));
				processedByMessage.set(messageId, nextIds);
			}

			for (const [messageId, nextIds] of processedByMessage.entries()) {
				await updateMessageFileIds(client, messageId, nextIds);
				updatedMessageCount++;
				console.log(
					`[message_updated] refund=${refundRequestId} id=${messageId} file_ids=[${nextIds.join(', ')}]`,
				);
			}

			console.log(
				`[refund_saved] refund=${refundRequestId} messages_updated=${processedByMessage.size} remaining=${remainingRefunds}`,
			);
		}

		console.log('\n[done] migration finished');
		console.log(`  refund_created_from: ${CREATED_FROM ?? 'all'}`);
		console.log(`  refunds scanned: ${refundIds.length}`);
		if (REFUND_ID != null) {
			console.log(`  refund_request_id filter: ${REFUND_ID}`);
		}
		console.log(`  downloaded files: ${downloadedCount}`);
		console.log(`  reused existing file rows: ${reusedFileCount}`);
		console.log(`  updated messages: ${updatedMessageCount}`);
		console.log(`  skipped attachments: ${skippedCount}`);
	} finally {
		await client.end();
		console.log('[info] DB connection closed');
	}
}

main().catch(error => {
	console.error('[fatal]', error);
	process.exit(1);
});
