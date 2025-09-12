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

		const limitedRows = rows.slice(0, 50);
		// Уберём хвостовые пустые колонки по всем строкам предпросмотра
		const maxNonEmptyCol = limitedRows.reduce((max, r) => {
			for (let i = r.length - 1; i >= 0; i -= 1) {
				if ((r[i] ?? '').toString().trim() !== '') return Math.max(max, i);
			}
			return max;
		}, -1);
		const trimmedRows = limitedRows.map(r => r.slice(0, maxNonEmptyCol + 1));
		// Единый формат CSV: разделитель ;, UTF-8, экранирование по RFC4180
		const csvContent = this.rowsToCsv(trimmedRows, ';');

		const ts = Date.now();
		const baseName = pathBasename(effectiveInput).replace(/\.[^.]+$/, '');
		const outputPath = pathJoin(outputDir, `${ts}_${baseName}.csv`);
		await fs.writeFile(outputPath, csvContent, 'utf8');
		this.logger.log(`CSV preview created: ${outputPath}`);
		return outputPath;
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

	private async readFirstLinesFromText(filePath: string): Promise<string[][]> {
		const content = await this.readTextFileDecoded(filePath);
		const lines = content.split(/\r?\n/).slice(0, 50);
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
