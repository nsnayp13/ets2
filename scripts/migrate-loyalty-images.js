/**
 * Скрипт миграции фотографий loyalty продуктов:
 * - Читает loyalty_product_images из БД
 * - Скачивает файлы с https://siteapi.etsgroup.ru
 * - Сохраняет в nas/uploads/loyalty/
 * - Создаёт записи в таблице file
 * - Обновляет loyalty_product.file_ids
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
			SELECT id, loyalty_product_id, name, path
			FROM public.loyalty_product_images
			ORDER BY loyalty_product_id, id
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

		// 3. Для каждого продукта скачиваем файлы и создаём FileEntity
		let processedImages = 0;
		let skippedImages = 0;

		for (const [productId, productImages] of byProduct) {
			const fileIds = [];

			for (const img of productImages) {
				const imgPath = img.path;
				// Строим URL: если path уже начинается с http — используем как есть
				const fileUrl = imgPath.startsWith('http')
					? imgPath
					: `${MEDIA_BASE_URL}${imgPath.startsWith('/') ? '' : '/'}${imgPath}`;

				const filename = guessFilename(imgPath, img.name);
				const destPath = path.join(UPLOAD_DIR, filename);
				const relativeFilepath = `${UPLOAD_SUBDIR}/${filename}`.replace(/\\/g, '/');

				// Проверяем, нет ли уже записи с таким filepath
				const { rows: existing } = await client.query(
					`SELECT id FROM public.file WHERE filepath = $1 LIMIT 1`,
					[relativeFilepath],
				);

				if (existing.length > 0) {
					console.log(`  [skip] Файл уже существует в БД: ${relativeFilepath} (id=${existing[0].id})`);
					fileIds.push(existing[0].id);
					skippedImages++;
					continue;
				}

				// Скачиваем файл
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
					[filename, relativeFilepath, mimeType],
				);

				const newFileId = inserted[0].id;
				fileIds.push(newFileId);
				processedImages++;
				console.log(`  [file_created] id=${newFileId}, path=${relativeFilepath}`);
			}

			if (fileIds.length === 0) {
				console.log(`[product ${productId}] Нет успешно обработанных файлов, file_ids не обновляем`);
				continue;
			}

			// 4. Обновляем loyalty_product.file_ids
			const fileIdsArray = `{${fileIds.join(',')}}`;
			await client.query(
				`UPDATE public.loyalty_product SET file_ids = $1 WHERE id = $2`,
				[fileIdsArray, productId],
			);

			console.log(`[product ${productId}] file_ids обновлён: [${fileIds.join(', ')}]`);
		}

		console.log('\n[done] Миграция завершена');
		console.log(`  Обработано изображений: ${processedImages}`);
		console.log(`  Пропущено (ошибка/дубль): ${skippedImages}`);

	} finally {
		await client.end();
		console.log('[info] Подключение к БД закрыто');
	}
}

main().catch((err) => {
	console.error('[fatal]', err);
	process.exit(1);
});
