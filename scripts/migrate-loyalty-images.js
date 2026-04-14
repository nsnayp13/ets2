/**
 * Скрипт миграции фотографий loyalty продуктов:
 * - Читает loyalty_product_images из БД
 * - Скачивает файлы с https://siteapi.etsgroup.ru
 * - Сохраняет в nas/uploads/loyalty/
 * - Создаёт записи в таблице file
 * - Обновляет loyalty_product.file_ids
 *
 * Если в public.file уже есть filepath, но файла нет на диске (NAS) — скачивает снова и пишет байты
 * (иначе превью в FileService даёт ENOENT).
 *
 * Запуск: node scripts/migrate-loyalty-images.js
 * или:    node scripts/migrate-loyalty-images.js --env .env.production
 */

'use strict';

const { Client } = require('pg');
const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { randomUUID } = require('crypto');

// --- Конфигурация ---
const ENV_FILE = process.argv.includes('--env')
	? process.argv[process.argv.indexOf('--env') + 1]
	: '.env.development';

loadEnv(ENV_FILE);

const DB_CONFIG = {
	host: process.env.CFG_DB_HOST || '10.0.30.14',
	user: process.env.CFG_DB_USERNAME || 'postgres',
	password: process.env.CFG_DB_PASSWORD,
	database: process.env.CFG_DB_DATABASE,
	port: parseInt(process.env.CFG_DB_PORT || '5432', 10),
};

const MEDIA_BASE_URL = process.env.MEDIA_URL || 'https://siteapi.etsgroup.ru';
const NAS_FOLDER = process.env.FOLDER_NAS || 'nas';
const UPLOAD_SUBDIR = 'uploads/loyalty';
const UPLOAD_DIR = path.join(NAS_FOLDER, UPLOAD_SUBDIR);

// --- Утилиты ---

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

		transport.get(url, { rejectUnauthorized: false }, (res) => {
			if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
				return downloadFile(res.headers.location).then(resolve).catch(reject);
			}
			if (res.statusCode !== 200) {
				return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
			}
			const contentType = res.headers['content-type'] || 'application/octet-stream';
			const mimeType = contentType.split(';')[0].trim();
			const chunks = [];
			res.on('data', (chunk) => chunks.push(chunk));
			res.on('end', () => resolve({ buffer: Buffer.concat(chunks), mimeType }));
			res.on('error', reject);
		}).on('error', reject);
	});
}

function guessFilename(imagePath, imageName) {
	// Если name уже содержит расширение — используем его
	if (imageName && /\.[a-zA-Z]{2,5}$/.test(imageName)) {
		return imageName.replace(/[^\p{L}\p{N}._-]/gu, '_');
	}
	// Берём basename из пути
	const base = path.basename(imagePath).split('?')[0];
	return base || `image_${Date.now()}`;
}

function sanitizeFilename(filename) {
	return String(filename || '').replace(/[^\p{L}\p{N}._ -]/gu, '_').trim();
}

function splitNameExt(filename) {
	const ext = path.extname(filename || '');
	const name = ext ? filename.slice(0, -ext.length) : filename;
	return { name, ext };
}

function buildGeneratedFilename(productId, legacyFilename) {
	const safeLegacy = sanitizeFilename(legacyFilename || 'image.bin');
	const { name, ext } = splitNameExt(safeLegacy);
	const safeBase = sanitizeFilename(name || 'image');
	const finalExt = ext || '.bin';
	return `${productId}_${Date.now()}_${randomUUID()}_${safeBase}${finalExt}`;
}

// --- Основная логика ---

async function main() {
	console.log(`[info] Подключение к БД ${DB_CONFIG.host}:${DB_CONFIG.port}/${DB_CONFIG.database}`);

	const client = new Client(DB_CONFIG);
	await client.connect();
	console.log('[info] Подключено к БД');

	// Гарантируем наличие директории
	fs.mkdirSync(UPLOAD_DIR, { recursive: true });
	console.log(`[info] Директория: ${UPLOAD_DIR}`);

	try {
		// 1. Получаем все изображения с привязкой к продукту
		const { rows: images } = await client.query(`
			SELECT
				img.id,
				img.loyalty_product_id,
				img.name,
				img.path,
				lp.file_ids AS current_file_ids
			FROM public.loyalty_product_images img
			LEFT JOIN public.loyalty_product lp ON lp.id = img.loyalty_product_id
			ORDER BY img.loyalty_product_id, img.id
		`);

		if (images.length === 0) {
			console.log('[info] Нет изображений в loyalty_product_images — ничего делать не нужно');
			return;
		}

		console.log(`[info] Найдено изображений: ${images.length}`);

		// 2. Группируем по продукту
		const byProduct = new Map();
		for (const img of images) {
			const pid = String(img.loyalty_product_id);
			if (!byProduct.has(pid)) byProduct.set(pid, []);
			byProduct.get(pid).push(img);
		}

		console.log(`[info] Продуктов с изображениями: ${byProduct.size}`);

		// 3. Для каждого продукта:
		//    - находим совпадения по legacy имени файла и убираем ТОЛЬКО связь из file_ids
		//    - public.file не удаляем
		//    - скачиваем legacy-файлы заново с новыми UUID-именами и привязываем
		let processedImages = 0;
		let skippedImages = 0;
		let unlinkedFileIds = 0;

		for (const [productId, productImages] of byProduct) {
			const newFileIds = [];
			const currentFileIds = Array.isArray(productImages[0]?.current_file_ids)
				? productImages[0].current_file_ids
						.map((id) => Number(id))
						.filter((id) => Number.isFinite(id))
				: [];
			const currentFileIdSet = new Set(currentFileIds);
			const idsToUnlink = new Set();
			const currentFileRowsById = new Map();
			if (currentFileIds.length > 0) {
				const { rows: currentFileRows } = await client.query(
					`SELECT id, filename, filepath FROM public.file WHERE id = ANY($1::int[])`,
					[currentFileIds],
				);
				for (const row of currentFileRows) {
					const id = Number(row.id);
					if (Number.isFinite(id)) {
						currentFileRowsById.set(id, row);
					}
				}
			}

			for (const img of productImages) {
				const imgPath = img.path;
				// Строим URL: если path уже начинается с http — используем как есть
				const fileUrl = imgPath.startsWith('http')
					? imgPath
					: `${MEDIA_BASE_URL}${imgPath.startsWith('/') ? '' : '/'}${imgPath}`;

				// Это legacy-имя/путь, по которым ищем старые file-строки для удаления/отвязки
				const legacyFilename = guessFilename(imgPath, img.name);

				// Ищем совпадения ТОЛЬКО по имени файла среди уже привязанных file_ids товара.
				// Путь не используем для матчинга, т.к. папки legacy/new могут различаться.
				let hasMatch = false;
				for (const currentFileId of currentFileIdSet) {
					const currentFileRow = currentFileRowsById.get(currentFileId);
					if (!currentFileRow) continue;
					const filename = String(currentFileRow.filename || '');
					const filepathBasename = path.basename(String(currentFileRow.filepath || ''));
					if (filename === legacyFilename || filepathBasename === legacyFilename) {
						hasMatch = true;
						if (!idsToUnlink.has(currentFileId)) {
							idsToUnlink.add(currentFileId);
							unlinkedFileIds++;
							console.log(
								`  [unlink] product=${productId} file_id=${currentFileId} matched legacy name=${legacyFilename}`,
							);
						}
					}
				}

				// Новую загрузку/связь делаем только если реально было совпадение со старым именем.
				if (!hasMatch) {
					console.log(
						`  [no_match] product=${productId} legacy name=${legacyFilename}, пропускаем без изменений`,
					);
					continue;
				}

				// Создаём новый файл с новым UUID-именем
				const generatedFilename = buildGeneratedFilename(productId, legacyFilename);
				const destPath = path.join(UPLOAD_DIR, generatedFilename);
				const relativeFilepath = `${UPLOAD_SUBDIR}/${generatedFilename}`.replace(/\\/g, '/');

				// Скачиваем legacy-файл
				let buffer, mimeType;
				try {
					console.log(`  [download] ${fileUrl}`);
					({ buffer, mimeType } = await downloadFile(fileUrl));
				} catch (err) {
					console.error(`  [error] Не удалось скачать ${fileUrl}: ${err.message}`);
					skippedImages++;
					continue;
				}

				// Сохраняем на диск
				fs.writeFileSync(destPath, buffer);
				console.log(`  [saved] ${destPath} (${buffer.length} bytes, ${mimeType})`);

				// Создаём запись в таблице file
				const { rows: inserted } = await client.query(
					`INSERT INTO public.file (filename, filepath, mime_type, saved, created_at)
					 VALUES ($1, $2, $3, false, now())
					 RETURNING id`,
					[generatedFilename, relativeFilepath, mimeType],
				);

				const newFileId = Number(inserted[0].id);
				newFileIds.push(newFileId);
				processedImages++;
				console.log(`  [file_created] id=${newFileId}, path=${relativeFilepath}`);
			}

			if (newFileIds.length === 0 && idsToUnlink.size === 0) {
				console.log(`[product ${productId}] Нет изменений по file_ids`);
				continue;
			}

			// 4. Обновляем loyalty_product.file_ids:
			//    - убираем старые legacy file_ids (только совпавшие)
			//    - добавляем новые file_ids с UUID-именами
			const keptCurrentIds = currentFileIds.filter((id) => !idsToUnlink.has(id));
			const nextFileIds = Array.from(
				new Set(
					[...keptCurrentIds, ...newFileIds]
						.map((id) => Number(id))
						.filter((id) => Number.isFinite(id)),
				),
			);
			const fileIdsArray = nextFileIds.length ? `{${nextFileIds.join(',')}}` : null;
			await client.query(
				`UPDATE public.loyalty_product SET file_ids = $1 WHERE id = $2`,
				[fileIdsArray, productId],
			);

			console.log(`[product ${productId}] file_ids обновлён: [${nextFileIds.join(', ')}]`);
		}

		console.log('\n[done] Миграция завершена');
		console.log(`  Обработано изображений (созданы новые file rows): ${processedImages}`);
		console.log(`  Удалено связей из loyalty_product.file_ids: ${unlinkedFileIds}`);
		console.log(`  Пропущено (ошибка скачивания): ${skippedImages}`);

	} finally {
		await client.end();
		console.log('[info] Подключение к БД закрыто');
	}
}

main().catch((err) => {
	console.error('[fatal]', err);
	process.exit(1);
});
