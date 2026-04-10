import { Injectable, Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { promises as fs } from 'node:fs';
import { createWriteStream } from 'node:fs';
import { tmpdir } from 'node:os';
import { promisify } from 'node:util';
import { path7za as sevenZipPath7za } from '7zip-bin';
import {
	basename as pathBasename,
	extname as pathExtname,
	isAbsolute as pathIsAbsolute,
	join as pathJoin,
	dirname as pathDirname,
	resolve as pathResolve,
} from 'node:path';
import * as XLSX from '@e965/xlsx';
import * as unzipper from 'unzipper';
import * as chardet from 'jschardet';
import * as iconv from 'iconv-lite';
import * as readline from 'node:readline';

const execFileAsync = promisify(execFile);

/** Внутри .zip/.rar — только эти расширения (извлечение и автозагрузка из писем). */
export const SUPPORTED_PRICE_EXTENSIONS = ['.csv', '.xlsx', '.xls', '.txt'] as const;

/**
 * Вложение в письме (верхний уровень): только эти расширения в имени файла.
 * Архивы распаковываются; внутри допускаются только {@link SUPPORTED_PRICE_EXTENSIONS}.
 */
export const EMAIL_TOP_LEVEL_PRICE_ATTACHMENT_EXTENSIONS = [
	'.zip',
	'.rar',
	...SUPPORTED_PRICE_EXTENSIONS,
] as const;

@Injectable()
export class NasFilePreviewService {
	private readonly logger = new Logger(NasFilePreviewService.name);

	constructor(private readonly coreConfig: CoreConfig) {}

	/** Преобразует строки в текст с разделителем (для ChatGPT и логов). Без сохранения в файл. */
	rowsToDelimitedString(rows: string[][], delimiter = ';'): string {
		return this.rowsToCsv(rows, delimiter);
	}

	// Читает ВСЕ строки исходного файла в виде массива массивов строк
	async readAllRows(inputPath: string): Promise<string[][]> {
		const baseDir = this.resolveNasBaseDir();
		const effectiveInput = this.resolveInputPath(baseDir, inputPath);
		const rows = await this.readRowsUnified(effectiveInput, 'all');
		return this.normalizeRows(rows);
	}

	private normalizeRows(rows: string[][]): string[][] {
		const idx = rows.findIndex(r => r && r.some(c => String(c ?? '').trim() !== ''));
		return idx >= 0 ? rows.slice(idx) : rows;
	}

	private resolveNasBaseDir(): string {
		const baseFolder = this.coreConfig.folderNas;
		return pathIsAbsolute(baseFolder) ? baseFolder : pathResolve(process.cwd(), baseFolder);
	}

	private resolveInputPath(baseDir: string, inputPath: string): string {
		if (pathIsAbsolute(inputPath)) return inputPath;
		return pathJoin(baseDir, inputPath);
	}

	// Унифицированное чтение рядов с поддержкой zip/обычных файлов
	private async readRowsUnified(filePath: string, mode: 'first' | 'all'): Promise<string[][]> {
		const ext = pathExtname(filePath).toLowerCase();
		if (ext === '.zip') {
			return this.readRowsFromZip(filePath, mode);
		}
		if (ext === '.xlsx' || ext === '.xls') {
			return this.readRowsFromSpreadsheet(filePath, mode);
		}
		if (ext === '.csv') {
			return this.readRowsFromCsv(filePath, mode);
		}
		if (ext === '.txt') {
			return this.readRowsFromText(filePath, mode);
		}
		// Попытка прочитать как CSV через XLSX
		try {
			return this.readRowsFromCsv(filePath, mode);
		} catch {
			this.logger.error(`Unsupported file type: ${ext}`);
			throw new Error(`Unsupported file type: ${ext}`);
		}
	}

	private async readRowsFromZip(zipPath: string, mode: 'first' | 'all'): Promise<string[][]> {
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = [...SUPPORTED_PRICE_EXTENSIONS];
		const entry = directory.files.find(
			f =>
				!f.path.endsWith('/') &&
				preferredExts.some(ext => f.path.toLowerCase().endsWith(ext)),
		);
		if (!entry) throw new Error('No supported files found inside zip');

		const tmpPath = pathJoin(tmpdir(), `${Date.now()}_${pathBasename(entry.path)}`);
		await new Promise<void>((resolve, reject) => {
			entry
				.stream()
				.pipe(createWriteStream(tmpPath))
				.on('finish', () => resolve())
				.on('error', err => reject(err));
		});

		try {
			const ext = pathExtname(tmpPath).toLowerCase();
			if (ext === '.xlsx' || ext === '.xls')
				return this.readRowsFromSpreadsheet(tmpPath, mode);
			if (ext === '.csv') return this.readRowsFromCsv(tmpPath, mode);
			if (ext === '.txt') return this.readRowsFromText(tmpPath, mode);
			throw new Error(`Unsupported inner file type: ${ext}`);
		} finally {
			await fs.unlink(tmpPath);
		}
	}

	// Извлекает первый поддерживаемый файл из zip рядом с архивом и удаляет архив. Возвращает путь к сохранённому файлу
	async extractZipFirstSupported(zipPath: string): Promise<string> {
		const res = await this.unzipExtractSupported(zipPath, 'first');
		return res[0];
	}

	// Извлекает все поддерживаемые файлы из zip рядом с архивом и удаляет архив. Возвращает пути извлечённых файлов
	async extractZipAllSupported(zipPath: string): Promise<string[]> {
		return this.unzipExtractSupported(zipPath, 'all');
	}

	private async unzipExtractSupported(zipPath: string, mode: 'first' | 'all'): Promise<string[]> {
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = [...SUPPORTED_PRICE_EXTENSIONS];
		const files = directory.files.filter(
			f =>
				!f.path.endsWith('/') &&
				preferredExts.some(ext => f.path.toLowerCase().endsWith(ext)),
		);
		if (files.length === 0) throw new Error('No supported files found inside zip');
		const processEntries = mode === 'first' ? files.slice(0, 1) : files;
		const destDir = pathDirname(zipPath);
		const extracted: string[] = [];
		for (const entry of processEntries) {
			const innerBase = pathBasename(entry.path);
			const baseName = innerBase.replace(/\.[^.]+$/, '');
			const ext = pathExtname(innerBase);
			let candidate = pathJoin(destDir, innerBase);
			let idx = 1;
			while (true) {
				try {
					await fs.stat(candidate);
					candidate = pathJoin(destDir, `${baseName}__${idx}${ext}`);
					idx += 1;
				} catch {
					break;
				}
			}
			const destPath = candidate;
			await new Promise<void>((resolve, reject) => {
				entry
					.stream()
					.pipe(createWriteStream(destPath))
					.on('finish', () => resolve())
					.on('error', err => reject(err));
			});
			extracted.push(destPath);
		}
		await fs.unlink(zipPath);
		return extracted;
	}

	/**
	 * Извлекает поддерживаемые прайсы (.csv, .xlsx, .xls, .txt) из zip в destDir.
	 * Архив не удаляет (для повторных прогонов задач и хранения оригинала).
	 * Имена берутся только из basename(entry) — без zip-slip.
	 */
	async extractSupportedFilesFromZipToDirectory(
		zipPath: string,
		destDir: string,
		options?: { maxFiles?: number },
	): Promise<string[]> {
		const maxFiles = options?.maxFiles ?? 50;
		await fs.mkdir(destDir, { recursive: true });
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = [...SUPPORTED_PRICE_EXTENSIONS];
		const files = directory.files.filter(f => {
			if (f.path.endsWith('/')) return false;
			const norm = f.path.replace(/\\/g, '/');
			if (norm.split('/').some(seg => seg === '..')) return false;
			if (norm.includes('__MACOSX/')) return false;
			const base = pathBasename(norm);
			if (base.startsWith('._') || base === '.DS_Store') return false;
			const lower = norm.toLowerCase();
			return preferredExts.some(ext => lower.endsWith(ext));
		});
		if (files.length === 0) {
			return [];
		}
		if (files.length > maxFiles) {
			this.logger.warn(
				`ZIP ${zipPath}: найдено ${files.length} подходящих файлов, извлекаем первые ${maxFiles}`,
			);
		}
		const processEntries = files.slice(0, maxFiles);
		const extracted: string[] = [];
		for (const entry of processEntries) {
			const innerBase = pathBasename(entry.path.replace(/\\/g, '/'));
			const baseName = innerBase.replace(/\.[^.]+$/, '');
			const ext = pathExtname(innerBase);
			let candidate = pathJoin(destDir, innerBase);
			let idx = 1;
			while (true) {
				try {
					await fs.stat(candidate);
					candidate = pathJoin(destDir, `${baseName}__${idx}${ext}`);
					idx += 1;
				} catch {
					break;
				}
			}
			await new Promise<void>((resolve, reject) => {
				entry
					.stream()
					.pipe(createWriteStream(candidate))
					.on('finish', () => resolve())
					.on('error', err => reject(err));
			});
			extracted.push(candidate);
		}
		return extracted;
	}

	/**
	 * Извлекает поддерживаемые прайсы из RAR: сначала unrar (UNRAR_PATH / PATH), затем 7z.
	 * В Docker Alpine: собранный из unrarsrc unrar; 7zip из apk (LGPL) часто не открывает RAR.
	 * Архив не удаляет. Имена — только basename, плоская выдача в destDir (как ZIP).
	 */
	async extractSupportedFilesFromRarToDirectory(
		rarPath: string,
		destDir: string,
		options?: { maxFiles?: number },
	): Promise<string[]> {
		const maxFiles = options?.maxFiles ?? 50;
		await fs.mkdir(destDir, { recursive: true });
		const stagingDir = pathJoin(destDir, `_rar_staging_${randomUUID()}`);
		await fs.mkdir(stagingDir, { recursive: true });

		try {
			await this.extractRarToStagingWithFallback(rarPath, stagingDir);
			let candidates = await this.collectSupportedPriceFilesRecursive(stagingDir);
			candidates = candidates.sort((a, b) => a.localeCompare(b));
			if (candidates.length === 0) {
				return [];
			}
			if (candidates.length > maxFiles) {
				this.logger.warn(
					`RAR ${rarPath}: найдено ${candidates.length} подходящих файлов, извлекаем первые ${maxFiles}`,
				);
				candidates = candidates.slice(0, maxFiles);
			}

			const extracted: string[] = [];
			for (const absSrc of candidates) {
				const innerBase = pathBasename(absSrc);
				const baseName = innerBase.replace(/\.[^.]+$/, '');
				const innerExt = pathExtname(innerBase);
				let candidate = pathJoin(destDir, innerBase);
				let idx = 1;
				while (true) {
					try {
						await fs.stat(candidate);
						candidate = pathJoin(destDir, `${baseName}__${idx}${innerExt}`);
						idx += 1;
					} catch {
						break;
					}
				}
				await this.moveFileWithFallback(absSrc, candidate);
				extracted.push(candidate);
			}
			return extracted;
		} finally {
			await fs.rm(stagingDir, { recursive: true, force: true });
		}
	}

	private resolveSevenZipBinary(): string {
		const fromEnv = process.env.SEVEN_ZIP_PATH?.trim();
		if (fromEnv) return fromEnv;
		return sevenZipPath7za;
	}

	private resolveUnrarBinary(): string {
		const fromEnv = process.env.UNRAR_PATH?.trim();
		if (fromEnv) return fromEnv;
		return 'unrar';
	}

	/** unrar, затем 7z; между попытками staging очищается. */
	private async extractRarToStagingWithFallback(
		archivePath: string,
		stagingDir: string,
	): Promise<void> {
		let lastUnrar = '';
		try {
			await this.runUnrarExtract(archivePath, stagingDir);
			return;
		} catch (e: unknown) {
			lastUnrar = e instanceof Error ? e.message : String(e);
		}
		await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => undefined);
		await fs.mkdir(stagingDir, { recursive: true });
		this.logger.warn(
			`RAR ${pathBasename(archivePath)}: unrar не открёл, повтор через 7z (${this.resolveSevenZipBinary()}). Причина: ${lastUnrar.slice(0, 500)}`,
		);
		try {
			await this.runSevenZipExtract(archivePath, stagingDir);
		} catch (e2: unknown) {
			const z = e2 instanceof Error ? e2.message : String(e2);
			throw new Error(
				`RAR ${pathBasename(archivePath)}: unrar — ${lastUnrar}; 7z — ${z}`,
			);
		}
	}

	private async runSevenZipExtract(archivePath: string, outputDir: string): Promise<void> {
		const bin = this.resolveSevenZipBinary();
		const outArg = `-o${outputDir}`;
		try {
			await execFileAsync(bin, ['x', '-y', '-bd', outArg, archivePath], {
				maxBuffer: 64 * 1024 * 1024,
				windowsHide: true,
			});
		} catch (e: unknown) {
			const err = e as { stderr?: Buffer; stdout?: Buffer; message?: string };
			const detail = (err.stderr || err.stdout)?.toString()?.trim() || err.message || String(e);
			throw new Error(detail || '7z extract failed');
		}
	}

	/** UnRAR: бинарь из образа (сборка unrarsrc), WinRAR UnRAR в PATH или UNRAR_PATH. */
	private async runUnrarExtract(archivePath: string, outputDir: string): Promise<void> {
		const bin = this.resolveUnrarBinary();
		try {
			await execFileAsync(bin, ['x', '-o+', '-y', archivePath, outputDir], {
				maxBuffer: 64 * 1024 * 1024,
				windowsHide: true,
			});
		} catch (e: unknown) {
			const err = e as { stderr?: Buffer; stdout?: Buffer; message?: string };
			const detail = (err.stderr || err.stdout)?.toString()?.trim() || err.message || String(e);
			throw new Error(detail || 'unrar extract failed');
		}
	}

	private async collectSupportedPriceFilesRecursive(rootDir: string): Promise<string[]> {
		const out: string[] = [];
		const walk = async (dir: string): Promise<void> => {
			let entries: Awaited<ReturnType<typeof fs.readdir>>;
			try {
				entries = await fs.readdir(dir, { withFileTypes: true });
			} catch {
				return;
			}
			for (const ent of entries) {
				const full = pathJoin(dir, ent.name);
				if (ent.isDirectory()) {
					if (ent.name === '__MACOSX') continue;
					await walk(full);
				} else {
					if (ent.name.startsWith('._') || ent.name === '.DS_Store') continue;
					const lower = ent.name.toLowerCase();
					if (SUPPORTED_PRICE_EXTENSIONS.some(ext => lower.endsWith(ext))) {
						out.push(full);
					}
				}
			}
		};
		await walk(rootDir);
		return out;
	}

	private async moveFileWithFallback(src: string, dest: string): Promise<void> {
		try {
			await fs.rename(src, dest);
		} catch (e) {
			if ((e as NodeJS.ErrnoException).code === 'EXDEV') {
				await fs.copyFile(src, dest);
				await fs.unlink(src);
			} else {
				throw e;
			}
		}
	}

	private async readRowsFromSpreadsheet(
		filePath: string,
		mode: 'first' | 'all',
	): Promise<string[][]> {
		const workbook = XLSX.readFile(filePath, { cellDates: false });
		const sheetName = workbook.SheetNames[0];
		if (!sheetName) return [];
		const sheet = workbook.Sheets[sheetName];

		// Проверяем реальный диапазон листа
		const range = sheet['!ref'];
		const decodedRange = range ? XLSX.utils.decode_range(range) : null;
		const actualRows = decodedRange ? decodedRange.e.r + 1 : 0;

		this.logger.debug(`Excel file: detected range=${range}, rows=${actualRows}`);

		// Если диапазон слишком мал (меньше 100 строк), но файл большой - принудительно читаем больше
		let json: string[][];
		if (actualRows < 100 && mode === 'all') {
			// Принудительно читаем до 500000 строк для больших файлов
			json = XLSX.utils.sheet_to_json<string[]>(sheet, {
				header: 1,
				raw: false,
				range: 'A1:Z500000',
				defval: '',
			}) as unknown as string[][];

			// Находим последнюю строку с данными
			let lastRowWithData = -1;
			for (let i = json.length - 1; i >= 0; i--) {
				const row = json[i];
				if (
					Array.isArray(row) &&
					row.some(
						cell => cell !== null && cell !== undefined && String(cell).trim() !== '',
					)
				) {
					lastRowWithData = i;
					break;
				}
			}

			// Обрезаем массив до последней строки с данными (включая все пустые строки до неё)
			if (lastRowWithData >= 0) {
				json = json.slice(0, lastRowWithData + 1);
			}

			this.logger.debug(
				`Excel file: forced reading, got ${json.length} rows up to last data row (index ${lastRowWithData})`,
			);
		} else {
			json = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false });
		}

		const arr = (json as unknown as string[][]) || [];
		// для XLSX пока читаем всё
		return mode === 'first' ? arr.slice(0, 50) : arr;
	}

	private async readRowsFromText(filePath: string, mode: 'first' | 'all'): Promise<string[][]> {
		if (mode === 'first') {
			const rows: string[][] = [];
			const rl = readline.createInterface({
				input: fs.open(filePath, 'r').then(fh => fh.createReadStream()),
				crlfDelay: Infinity,
			} as any);
			for await (const line of rl) {
				rows.push([line]);
				if (rows.length >= 50) break;
			}
			return rows;
		}
		const content = await this.readTextFileDecoded(filePath);
		const lines = content.split(/\r?\n/);
		return lines.map(line => [line]);
	}

	private async readRowsFromCsv(filePath: string, mode: 'first' | 'all'): Promise<string[][]> {
		if (mode === 'first') {
			// читаем как текст и берём первые 50 строк
			const content = await this.readTextFileDecoded(filePath);
			const lines = content.split(/\r?\n/).slice(0, 50);
			return lines.map(line => line.split(';'));
		}
		const text = await this.readTextFileDecoded(filePath);
		const wb = XLSX.read(text, { type: 'string' });
		const sheetName = wb.SheetNames[0];
		if (!sheetName) return [];
		const sheet = wb.Sheets[sheetName];
		const json = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false });
		return (json as unknown as string[][]) || [];
	}

	private async readTextFileDecoded(filePath: string): Promise<string> {
		const buf = await fs.readFile(filePath);
		const detected = chardet.detect(buf);
		const encRaw = (detected?.encoding || 'utf-8').toLowerCase();
		const encoding = this.normalizeEncoding(encRaw);

		if (!iconv.encodingExists(encoding)) return buf.toString('utf8');

		try {
			return iconv.decode(buf, encoding as any);
		} catch {
			return buf.toString('utf8');
		}
	}

	private normalizeEncoding(enc: string): string {
		if (enc.includes('1251')) return 'windows-1251';
		if (enc === 'ibm866' || enc === '866') return 'cp866';
		if (enc === 'koi8-r' || enc === 'koi8r') return 'koi8-r';
		if (enc === 'ascii') return 'utf-8';
		return enc;
	}

	private sampleRowsEvenly(rows: string[][], maxRows: number): string[][] {
		if (rows.length <= maxRows) return rows;

		const header = rows[0];
		const data = rows.slice(1);
		const count = Math.min(maxRows - 1, data.length); // -1 для заголовка

		const picked: string[][] = [];
		const used = new Set<number>();

		// Равномерно распределяем индексы
		for (let i = 0; i < count; i += 1) {
			const idx = Math.floor((i * data.length) / count);
			if (!used.has(idx)) {
				used.add(idx);
				picked.push(data[idx]);
			}
		}

		// На случай коллизий индексов доберём недостающее из равномерной сетки
		let j = 0;
		while (picked.length < count && j < data.length) {
			if (!used.has(j)) {
				used.add(j);
				picked.push(data[j]);
			}
			j += 1;
		}

		return [header, ...picked];
	}

	private rowsToCsv(rows: string[][], delimiter = ';'): string {
		const needsQuote = (s: string): boolean =>
			s.includes('"') || s.includes('\n') || s.includes('\r') || s.includes(delimiter);
		const escapeCell = (val: unknown): string => {
			const original = String(val ?? '');
			// Нормализуем двойные кавычки в одиночные для улучшения читабельности предпросмотра
			const s = original.replace(/"/g, "'");
			if (needsQuote(s)) return '"' + s.replace(/"/g, '""') + '"';
			return s;
		};
		return rows.map(r => r.map(escapeCell).join(delimiter)).join('\n') + '\n';
	}
}
