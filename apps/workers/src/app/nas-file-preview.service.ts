import { Injectable, Logger } from '@nestjs/common';
import { CoreConfig } from '@ets/config';
import { promises as fs } from 'node:fs';
import { createWriteStream } from 'node:fs';
import { tmpdir } from 'node:os';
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

@Injectable()
export class NasFilePreviewService {
	private readonly logger = new Logger(NasFilePreviewService.name);

	constructor(private readonly coreConfig: CoreConfig) {}

	// Главный публичный метод: принимает путь к файлу в NAS (абс./относит.),
	// создаёт CSV с первыми 50 строками в <FOLDER_NAS>/csv и возвращает абсолютный путь к результату
	async createPreviewCsv(inputPath: string): Promise<string> {
		const baseDir = this.resolveNasBaseDir();
		const effectiveInput = this.resolveInputPath(baseDir, inputPath);

		const outputDir = pathJoin(baseDir, 'csv');
		await fs.mkdir(outputDir, { recursive: true });

		const ext = pathExtname(effectiveInput).toLowerCase();
		let rows: string[][] = [];

		if (ext === '.zip') {
			rows = await this.extractAndReadFirstRowsFromZip(effectiveInput);
		} else if (ext === '.xlsx' || ext === '.xls') {
			rows = await this.readFirstRowsFromSpreadsheet(effectiveInput);
		} else if (ext === '.csv') {
			rows = await this.readFirstRowsFromCsv(effectiveInput);
		} else if (ext === '.txt') {
			rows = await this.readFirstLinesFromText(effectiveInput);
		} else {
			// Попытаемся как CSV через xlsx на всякий случай
			try {
				rows = await this.readFirstRowsFromCsv(effectiveInput);
			} catch {
				this.logger.error(`Unsupported file type: ${ext}`);
				throw new Error(`Unsupported file type: ${ext}`);
			}
		}

		// Нормализуем: удалим ведущие пустые строки, первую непустую оставим как заголовок
		const firstNonEmpty = rows.findIndex(r => r && r.some(c => String(c ?? '').trim() !== ''));
		const normalized = firstNonEmpty >= 0 ? rows.slice(firstNonEmpty) : rows;
		const limitedRows = normalized.slice(0, 50);
		// Формируем CSV без попыток обрезать "пустые" колонки — предпросмотр служит только для ChatGPT
		const csvContent = this.rowsToCsv(limitedRows, ';');

		const ts = Date.now();
		const baseName = pathBasename(effectiveInput).replace(/\.[^.]+$/, '');
		const outputPath = pathJoin(outputDir, `${ts}_${baseName}.csv`);
		await fs.writeFile(outputPath, csvContent, 'utf8');
		this.logger.log(`CSV preview created: ${outputPath}`);
		return outputPath;
	}

	// Читает ВСЕ строки исходного файла в виде массива массивов строк
	async readAllRows(inputPath: string): Promise<string[][]> {
		const baseDir = this.resolveNasBaseDir();
		const effectiveInput = this.resolveInputPath(baseDir, inputPath);
		const ext = pathExtname(effectiveInput).toLowerCase();
		if (ext === '.zip') return this.extractAndReadAllRowsFromZip(effectiveInput);
		if (ext === '.xlsx' || ext === '.xls')
			return this.normalizeRows(await this.readAllRowsFromSpreadsheet(effectiveInput));
		if (ext === '.csv')
			return this.normalizeRows(await this.readAllRowsFromCsv(effectiveInput));
		if (ext === '.txt')
			return this.normalizeRows(await this.readAllLinesFromText(effectiveInput));
		// Попытка прочитать как CSV
		return this.normalizeRows(await this.readAllRowsFromCsv(effectiveInput));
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

	private async extractAndReadFirstRowsFromZip(zipPath: string): Promise<string[][]> {
		const directory = await unzipper.Open.file(zipPath);
		// Ищем первый пригодный файл
		const preferredExts = ['.csv', '.xlsx', '.xls', '.txt'];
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
			if (ext === '.xlsx' || ext === '.xls') {
				return await this.readFirstRowsFromSpreadsheet(tmpPath);
			}
			if (ext === '.csv') {
				return await this.readFirstRowsFromCsv(tmpPath);
			}
			if (ext === '.txt') {
				return await this.readFirstLinesFromText(tmpPath);
			}
			throw new Error(`Unsupported inner file type: ${ext}`);
		} finally {
			// чистим временный файл
			await fs.unlink(tmpPath);
		}
	}

	private async extractAndReadAllRowsFromZip(zipPath: string): Promise<string[][]> {
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = ['.csv', '.xlsx', '.xls', '.txt'];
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
			if (ext === '.xlsx' || ext === '.xls') return this.readAllRowsFromSpreadsheet(tmpPath);
			if (ext === '.csv') return this.readAllRowsFromCsv(tmpPath);
			if (ext === '.txt') return this.readAllLinesFromText(tmpPath);
			throw new Error(`Unsupported inner file type: ${ext}`);
		} finally {
			await fs.unlink(tmpPath);
		}
	}

	// Извлекает первый поддерживаемый файл из zip рядом с архивом и удаляет архив. Возвращает путь к сохранённому файлу
	async extractZipFirstSupported(zipPath: string): Promise<string> {
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = ['.csv', '.xlsx', '.xls', '.txt'];
		const entry = directory.files.find(
			f =>
				!f.path.endsWith('/') &&
				preferredExts.some(ext => f.path.toLowerCase().endsWith(ext)),
		);
		if (!entry) throw new Error('No supported files found inside zip');
		const destDir = pathDirname(zipPath);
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
		await fs.unlink(zipPath);
		return destPath;
	}

	// Извлекает все поддерживаемые файлы из zip рядом с архивом и удаляет архив. Возвращает пути извлечённых файлов
	async extractZipAllSupported(zipPath: string): Promise<string[]> {
		const directory = await unzipper.Open.file(zipPath);
		const preferredExts = ['.csv', '.xlsx', '.xls', '.txt'];
		const entries = directory.files.filter(
			f =>
				!f.path.endsWith('/') &&
				preferredExts.some(ext => f.path.toLowerCase().endsWith(ext)),
		);
		if (entries.length === 0) throw new Error('No supported files found inside zip');
		const destDir = pathDirname(zipPath);
		const extracted: string[] = [];
		for (const entry of entries) {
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

	private async readFirstRowsFromSpreadsheet(filePath: string): Promise<string[][]> {
		// XLSX умеет читать xlsx/xls/csv
		const workbook = XLSX.readFile(filePath, { cellDates: false });
		const sheetName = workbook.SheetNames[0];
		if (!sheetName) return [];
		const sheet = workbook.Sheets[sheetName];
		const json = XLSX.utils.sheet_to_json<string[]>({ ...sheet }, { header: 1, raw: false });
		// json — массив строк (каждая строка — массив ячеек)
		return (json as unknown as string[][]) || [];
	}

	private async readAllRowsFromSpreadsheet(filePath: string): Promise<string[][]> {
		const workbook = XLSX.readFile(filePath, { cellDates: false });
		const sheetName = workbook.SheetNames[0];
		if (!sheetName) return [];
		const sheet = workbook.Sheets[sheetName];
		const json = XLSX.utils.sheet_to_json<string[]>({ ...sheet }, { header: 1, raw: false });
		return (json as unknown as string[][]) || [];
	}

	private async readFirstLinesFromText(filePath: string): Promise<string[][]> {
		const content = await this.readTextFileDecoded(filePath);
		const lines = content.split(/\r?\n/).slice(0, 50);
		return lines.map(line => [line]);
	}

	private async readAllLinesFromText(filePath: string): Promise<string[][]> {
		const content = await this.readTextFileDecoded(filePath);
		const lines = content.split(/\r?\n/);
		return lines.map(line => [line]);
	}

	private async readFirstRowsFromCsv(filePath: string): Promise<string[][]> {
		const text = await this.readTextFileDecoded(filePath);
		const wb = XLSX.read(text, { type: 'string' });
		const sheetName = wb.SheetNames[0];
		if (!sheetName) return [];
		const sheet = wb.Sheets[sheetName];
		const json = XLSX.utils.sheet_to_json<string[]>({ ...sheet }, { header: 1, raw: false });
		return (json as unknown as string[][]) || [];
	}

	private async readAllRowsFromCsv(filePath: string): Promise<string[][]> {
		const text = await this.readTextFileDecoded(filePath);
		const wb = XLSX.read(text, { type: 'string' });
		const sheetName = wb.SheetNames[0];
		if (!sheetName) return [];
		const sheet = wb.Sheets[sheetName];
		const json = XLSX.utils.sheet_to_json<string[]>({ ...sheet }, { header: 1, raw: false });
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
