import { Injectable, Logger } from '@nestjs/common';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { promises as fs } from 'node:fs';
import {
	basename as pathBasename,
	join as pathJoin,
	resolve as pathResolve,
	isAbsolute as pathIsAbsolute,
} from 'path';
import { randomUUID } from 'crypto';
import archiver from 'archiver';
import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { CoreConfig } from '@ets/config';
import { RefundBrandResponsibleService } from '@ets/service';
import { FileService } from '../file/file.service';
import type { RefundRequestGenerateDocumentInput } from './model/generate-refund-document/refund-request-generate-document.input';
import type { RefundRequestProductInput } from './model/generate-refund-document/refund-request-product.input';

/** Имена файлов основного письма (лежат в каталоге refund-templates, см. resolveRefundTemplateFile). */
const MAIN_LETTER_TEMPLATE = 'refund_template.docx';
const MAIN_LETTER_QUALITY_BEFORE = 'refund_before.docx';
const MAIN_LETTER_QUALITY_AFTER = 'refund_after.docx';

const DOCX_NAME = 'Возврат_ЕТС.docx';
const QUALITY_REASON_ID = 2;

type ArchiveEntry = {
	name: string;
	content: Buffer | string;
};

@Injectable()
export class RefundDocumentGenerateService {
	private readonly logger = new Logger(RefundDocumentGenerateService.name);

	constructor(
		private readonly coreConfig: CoreConfig,
		private readonly refundBrandResponsibleService: RefundBrandResponsibleService,
		private readonly fileService: FileService,
	) {}

	/**
	 * Генерирует документы по данным формы, упаковывает в zip,
	 * сохраняет в uploads/refund/tmp (FOLDER_NAS/uploads/refund/tmp) и возвращает token для скачивания.
	 * В архиве только основной docx (`refund_template` / `refund_before` / `refund_after`) и при «Качестве» — файлы из настроек бренда (рядом в корне zip, без .txt и без лишних вложений).
	 */
	async generate(input: RefundRequestGenerateDocumentInput): Promise<string> {
		const c = input.contractor;
		this.logger.log(
			`[refund-doc-gen] generate start: reasonId=${String(input.reasonId)} qualitySubtype=${String(input.qualitySubtype ?? '')} products=${input.products?.length ?? 0} docNumber=${String(input.document?.documentNumber ?? '')} contractor=${JSON.stringify({ title: c?.title ?? null, fullName: c?.fullName ?? null, code1c: c?.code1c ?? null })}`,
		);

		const token = randomUUID();
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = pathIsAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		const relDir = 'uploads/refund/tmp';
		const targetDir = pathJoin(baseDir, relDir);
		await fs.mkdir(targetDir, { recursive: true });
		const zipPath = pathJoin(targetDir, `${token}.zip`);

		const archive = archiver('zip', { zlib: { level: 6 } });
		const outStream = createWriteStream(zipPath);
		const entries = await this.buildArchiveEntries(input);

		await new Promise<void>((resolve, reject) => {
			outStream.on('close', () => resolve());
			archive.on('error', err => reject(err));
			archive.pipe(outStream);

			for (const entry of entries) {
				archive.append(entry.content, { name: entry.name });
			}

			archive.finalize();
		});

		this.logger.log(`[refund-doc-gen] generate done: token=${token} zipPath=${zipPath}`);
		return token;
	}

	private async buildArchiveEntries(
		input: RefundRequestGenerateDocumentInput,
	): Promise<ArchiveEntry[]> {
		const entries: ArchiveEntry[] = [];

		const templatePath = this.resolveMainRefundLetterTemplatePath(input);
		if (templatePath) {
			try {
				const docxBuffer = this.fillWordTemplate(templatePath, input);
				if (docxBuffer) {
					entries.push({ name: DOCX_NAME, content: docxBuffer });
				}
			} catch (err) {
				this.logger.warn(
					`Refund Word template fill failed: ${err instanceof Error ? err.message : String(err)}`,
				);
			}
		} else {
			this.logger.warn(
				`Основной шаблон письма не найден (${this.getRefundTemplateDirs().join('; ')}) — в архиве не будет docx.`,
			);
		}

		if (Number(input.reasonId) === QUALITY_REASON_ID) {
			await this.appendRefundBrandResponsibleFilesToArchive(input, entries);
		}

		this.logger.log(
			`[refund-doc-gen] zip: mainTemplate=${templatePath ?? 'none'} entries=${entries.map(e => e.name).join(', ') || '(empty)'}`,
		);

		return entries;
	}

	private async appendRefundBrandResponsibleFilesToArchive(
		input: RefundRequestGenerateDocumentInput,
		entries: ArchiveEntry[],
	): Promise<void> {
		const bid = input.brandId;
		if (bid == null || !Number.isFinite(Number(bid))) {
			return;
		}
		const row = await this.refundBrandResponsibleService.findByBrandIdForQualityArchive(
			Number(bid),
		);
		const ids = row?.fileIds?.filter(id => id != null && id > 0) ?? [];
		if (!ids.length) {
			return;
		}
		const usedNames = new Set(entries.map(e => e.name));
		for (const fileId of ids) {
			const data = await this.fileService.readFileBufferById(fileId);
			if (!data) {
				continue;
			}
			let name = this.sanitizeZipEntryFileName(data.filename);
			let archiveName = name;
			let counter = 1;
			while (usedNames.has(archiveName)) {
				const dot = name.lastIndexOf('.');
				const stem = dot > 0 ? name.slice(0, dot) : name;
				const ext = dot > 0 ? name.slice(dot) : '';
				name = `${stem}_${counter}${ext}`;
				archiveName = name;
				counter++;
			}
			usedNames.add(archiveName);
			entries.push({ name: archiveName, content: data.buffer });
		}
	}

	private sanitizeZipEntryFileName(name: string): string {
		const base = pathBasename(String(name).replace(/\0/g, ''));
		return base.replace(/[^\p{L}\p{N} ._()[\]-]/gu, '_') || 'file';
	}

	/**
	 * Шаблон для `Возврат_ЕТС.docx`: не качество → refund_template;
	 * качество → refund_before / refund_after по подтипу (refund_template не используется).
	 */
	private resolveMainRefundLetterTemplatePath(
		input: RefundRequestGenerateDocumentInput,
	): string | null {
		const reasonId = Number(input.reasonId);

		if (reasonId === QUALITY_REASON_ID) {
			const subtype = this.normalizeQualitySubtype(input.qualitySubtype);
			const fileName =
				subtype === 'before_installation'
					? MAIN_LETTER_QUALITY_BEFORE
					: subtype === 'after_installation'
						? MAIN_LETTER_QUALITY_AFTER
						: null;

			if (!fileName) {
				this.logger.warn(
					'Возврат по качеству: не удалось определить подтип (до/после установки) — основной docx письма не выбран. Ожидаются значения GraphQL BEFORE_INSTALLATION / AFTER_INSTALLATION или строки before_installation / after_installation.',
				);
				return null;
			}

			const found = this.findRefundTemplateFile(fileName);
			if (found) {
				return found;
			}
			this.logger.warn(
				`Возврат по качеству: не найден файл шаблона «${fileName}» в каталогах refund-templates (${this.getRefundTemplateDirs().join('; ')})`,
			);
			return null;
		}

		return this.findRefundTemplateFile(MAIN_LETTER_TEMPLATE);
	}

	/**
	 * GraphQL отдаёт имена enum (BEFORE_INSTALLATION), в БД/TS часто snake_case.
	 */
	private normalizeQualitySubtype(
		raw: string | null | undefined,
	): 'before_installation' | 'after_installation' | null {
		if (raw == null || raw === '') {
			return null;
		}
		const s = String(raw).trim();
		if (
			s === 'before_installation' ||
			s === 'BEFORE_INSTALLATION' ||
			s.toUpperCase() === 'BEFORE_INSTALLATION'
		) {
			return 'before_installation';
		}
		if (
			s === 'after_installation' ||
			s === 'AFTER_INSTALLATION' ||
			s.toUpperCase() === 'AFTER_INSTALLATION'
		) {
			return 'after_installation';
		}
		return null;
	}

	private getRefundTemplateDirs(): string[] {
		const cwd = process.cwd();
		const dirs = [
			pathJoin(cwd, 'apps/back/refund-templates'),
			pathJoin(cwd, 'refund-templates'),
			pathJoin(__dirname, 'refund-templates'),
			pathJoin(cwd, 'dist/apps/back/refund-templates'),
		];
		return [...new Set(dirs)];
	}

	private findRefundTemplateFile(fileName: string): string | null {
		for (const dir of this.getRefundTemplateDirs()) {
			const candidate = pathJoin(dir, fileName);
			if (existsSync(candidate)) {
				return candidate;
			}
		}
		return null;
	}

	/**
	 * Заполняет шаблон Word теми же переменными, что и в siteapi RefundService::createDocument.
	 * Поддерживаются:
	 * - цикл docxtemplater `${#items}` … `${/items}` в строке таблицы;
	 * - легаси-шаблон siteapi (PhpWord `cloneRowAndSetValues('counter', …)`): одна строка с `${counter}`, … без цикла — строка дублируется здесь до рендера.
	 */
	private fillWordTemplateBuffer(
		templateBuffer: Buffer,
		input: RefundRequestGenerateDocumentInput,
	): Buffer | null {
		const expandedBuffer = this.expandLegacyPhpWordProductRowsInDocx(templateBuffer, input);
		const zip = new PizZip(expandedBuffer);
		// `paragraphLoop: true` повторяет только один абзац (w:p). Цикл `{#items}`…`{/items}` в **разных
		// ячейках одной строки таблицы** тогда не размножает строку — в «письме/Возврат_ЕТС» остаётся одна позиция.
		// Для таблицы позиций нужен `false`: тогда docxtemplater расширяет секцию на всю строку (w:tr), см. README.
		const doc = new Docxtemplater(zip, {
			paragraphLoop: false,
			linebreaks: true,
			delimiters: { start: '${', end: '}' },
		});
		const data = this.buildTemplateData(input);
		doc.render(data);
		return doc.getZip().generate({
			type: 'nodebuffer',
			compression: 'DEFLATE',
			compressionOptions: { level: 6 },
		}) as Buffer;
	}

	private fillWordTemplate(
		templatePath: string,
		input: RefundRequestGenerateDocumentInput,
	): Buffer | null {
		const content = readFileSync(templatePath);
		return this.fillWordTemplateBuffer(content, input);
	}

	/**
	 * В siteapi строка таблицы клонировалась в PHP; без `${#items}` docxtemplater заполняет только
	 * скаляры из первой позиции — в Word остаётся одна строка. Дублируем `w:tr` с `${counter}` в XML.
	 */
	private expandLegacyPhpWordProductRowsInDocx(
		templateBuffer: Buffer,
		input: RefundRequestGenerateDocumentInput,
	): Buffer {
		const products = this.productsMarkedForReturn(input);
		if (products.length <= 1) {
			return templateBuffer;
		}

		const zip = new PizZip(templateBuffer);
		// Только основной документ: в header/footer `indexOf('<w:tr')` ловил бы `<w:trPr>` и ломал XML.
		let touched = false;

		for (const name of Object.keys(zip.files)) {
			if (name !== 'word/document.xml' || zip.files[name].dir) {
				continue;
			}
			const file = zip.files[name];
			const xml = file.asText();
			const next = this.expandLegacyPhpWordProductRowsInPartXml(xml, products);
			if (next !== xml) {
				zip.file(name, next);
				touched = true;
			}
		}

		if (touched) {
			this.logger.debug(
				`Refund docx: размножена строка таблицы (легаси PhpWord, ${products.length} поз.)`,
			);
		}

		return zip.generate({
			type: 'nodebuffer',
			compression: 'DEFLATE',
			compressionOptions: { level: 6 },
		}) as Buffer;
	}

	/** Части document/header/footer: если уже есть цикл `${#items}`, XML не трогаем. */
	private expandLegacyPhpWordProductRowsInPartXml(
		xml: string,
		products: RefundRequestProductInput[],
	): string {
		if (/\$\{#items\}/.test(xml) || /\$\{\/items\}/.test(xml)) {
			return xml;
		}
		const anchorPos = this.findLegacyRefundProductTableRowAnchorPosition(xml);
		if (anchorPos === -1) {
			return xml;
		}

		const slice = this.findWTrSliceContaining(xml, anchorPos);
		if (!slice) {
			return xml;
		}

		const rowTpl = xml.slice(slice.start, slice.end);
		/** Строки с правильным `counter` (1…n). Нельзя вызывать `buildItemsRows([p])` на одну позицию — всегда получится counter=1. */
		const itemRows = this.buildItemsRows(products);
		const rows = itemRows.map(row => this.substituteLegacyRefundRowPlaceholders(rowTpl, row));

		return xml.slice(0, slice.start) + rows.join('') + xml.slice(slice.end);
	}

	/**
	 * Строка таблицы с позициями: либо цельный `${counter}` (refund_template), либо Word разбил тег на
	 * несколько `<w:t>` + `w:proofErr` (refund_before / refund_after) — тогда подстроки `${counter}` в XML нет.
	 */
	private findLegacyRefundProductTableRowAnchorPosition(xml: string): number {
		const i = xml.indexOf('${counter}');
		if (i !== -1) {
			return i;
		}
		const j = xml.indexOf('<w:t>counter</w:t>');
		return j;
	}

	private findWTrSliceContaining(
		xml: string,
		needleOrPos: string | number,
	): { start: number; end: number } | null {
		const pos = typeof needleOrPos === 'number' ? needleOrPos : xml.indexOf(needleOrPos);
		if (pos === -1) {
			return null;
		}
		const rowStart = this.lastWTrElementOpenBefore(xml, pos);
		if (rowStart === -1) {
			return null;
		}
		const rowEnd = this.findClosingWTrEnd(xml, rowStart);
		if (rowEnd === -1 || rowEnd <= rowStart) {
			return null;
		}
		return { start: rowStart, end: rowEnd };
	}

	/** Открывающий тег строки таблицы Word `<w:tr …>`, не свойство `<w:trPr>`. */
	private nextWTrElementOpen(xml: string, fromIndex: number): number {
		let i = fromIndex;
		while (i < xml.length) {
			const idx = xml.indexOf('<w:tr', i);
			if (idx === -1) {
				return -1;
			}
			const after = xml.charAt(idx + 5);
			if (
				after === ' ' ||
				after === '\t' ||
				after === '\r' ||
				after === '\n' ||
				after === '>' ||
				after === '/'
			) {
				return idx;
			}
			i = idx + 5;
		}
		return -1;
	}

	private lastWTrElementOpenBefore(xml: string, beforePos: number): number {
		let last = -1;
		let pos = 0;
		while (true) {
			const idx = this.nextWTrElementOpen(xml, pos);
			if (idx === -1 || idx >= beforePos) {
				break;
			}
			last = idx;
			pos = idx + 5;
		}
		return last;
	}

	private findClosingWTrEnd(xml: string, trOpenStart: number): number {
		let depth = 1;
		let p = trOpenStart + 5;

		while (p < xml.length) {
			const nextOpen = this.nextWTrElementOpen(xml, p);
			const nextClose = xml.indexOf('</w:tr>', p);
			if (nextClose === -1) {
				return -1;
			}
			if (nextOpen !== -1 && nextOpen < nextClose) {
				depth++;
				p = nextOpen + 5;
			} else {
				depth--;
				if (depth === 0) {
					return nextClose + '</w:tr>'.length;
				}
				p = nextClose + 7;
			}
		}
		return -1;
	}

	/**
	 * Word иногда дробит `${name}` на `<w:t>${</w:t>…<w:t>name</w:t>…<w:t>}</w:t>` — тогда простой split не срабатывает.
	 */
	private replaceWordSplitDocxPlaceholderInRow(
		rowXml: string,
		fieldName: string,
		value: string,
	): string {
		const escapedName = fieldName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
		const re = new RegExp(
			`<w:r[^>]*>\\s*<w:t(?:\\s[^>]*)?>\\$\\{</w:t>\\s*</w:r>[\\s\\S]*?<w:r[^>]*>\\s*<w:t(?:\\s[^>]*)?>${escapedName}</w:t>\\s*</w:r>[\\s\\S]*?<w:r[^>]*>\\s*<w:t(?:\\s[^>]*)?>\\}</w:t>\\s*</w:r>`,
			'g',
		);
		return rowXml.replace(re, `<w:r><w:t>${value}</w:t></w:r>`);
	}

	private substituteLegacyRefundField(
		rowXml: string,
		fieldName: string,
		valueForWText: string,
	): string {
		const token = '${' + fieldName + '}';
		if (rowXml.includes(token)) {
			return rowXml.split(token).join(valueForWText);
		}
		return this.replaceWordSplitDocxPlaceholderInRow(rowXml, fieldName, valueForWText);
	}

	private substituteLegacyRefundRowPlaceholders(
		rowXml: string,
		row: {
			counter: number;
			number: string;
			name: string;
			declaration: string;
			qty: number;
			price: number;
		},
	): string {
		const esc = (s: string) =>
			s
				.replace(/&/g, '&amp;')
				.replace(/</g, '&lt;')
				.replace(/>/g, '&gt;')
				.replace(/"/g, '&quot;');

		let s = rowXml;
		s = this.substituteLegacyRefundField(s, 'counter', String(row.counter));
		s = this.substituteLegacyRefundField(s, 'number', esc(String(row.number)));
		s = this.substituteLegacyRefundField(s, 'name', esc(String(row.name)));
		s = this.substituteLegacyRefundField(s, 'declaration', esc(String(row.declaration)));
		s = this.substituteLegacyRefundField(s, 'qty', String(row.qty));
		s = this.substituteLegacyRefundField(s, 'price', String(row.price));
		return s;
	}

	/**
	 * Данные для шаблона Word — те же поля, что в siteapi RefundService::createDocument / addTable.
	 * Все значения — примитивы (строки/числа), без undefined.
	 */
	/** Только строки, реально отмеченные к возврату (защита и от старых клиентов без фильтра). */
	private productsMarkedForReturn(
		input: RefundRequestGenerateDocumentInput,
	): RefundRequestProductInput[] {
		return (input.products ?? []).filter(p => (p.qtyReturn ?? 0) > 0);
	}

	private buildTemplateData(
		input: RefundRequestGenerateDocumentInput,
	): Record<string, string | number | Array<Record<string, string | number>>> {
		const contractorTitle = String(input.contractor?.title ?? '').trim();
		const contractorLegalName = String(input.contractor?.fullName ?? '').trim();
		const contractorNameForLetter =
			contractorLegalName || contractorTitle || String(input.contractor?.code1c ?? '');
		const isSoleTrader =
			(contractorLegalName || contractorTitle).indexOf('Индивидуальный предприниматель') !==
			-1;
		const contactPosition = String(input.contact?.position ?? '');
		const contactPositionRp = String(
			input.contact?.positionRp ?? input.contact?.position ?? '',
		);
		const contactFullName = String(input.contact?.fullName ?? '');
		const contactFullNameRp = String(
			input.contact?.fullNameRp ?? input.contact?.fullName ?? '',
		);
		const documentNumber = String(input.document?.documentNumber ?? '');
		const documentDateRaw = String(input.document?.documentDate ?? '');
		const documentDateFormatted = this.formatDateDmY(documentDateRaw);
		const itemsReceivedDate = documentDateFormatted;

		const products = this.productsMarkedForReturn(input);
		const itemsPlural = products.length > 1;
		const items = this.buildItemsRows(products);
		const first = items[0];

		let itemsTotal = 0;
		for (const p of products) {
			const qty = p.qtyReturn ?? 0;
			const price = Number(p.price) || 0;
			itemsTotal += Math.round(qty * price * 100) / 100;
		}
		const documentYear = this.parseYear(documentDateRaw);
		const vatRate = documentYear >= 2026 ? 22 : 20;
		const totalTax = Math.round((itemsTotal / (100 + vatRate)) * vatRate * 100) / 100;
		const totalWhole = Math.floor(itemsTotal);
		const totalPart = itemsTotal - totalWhole;
		const taxWhole = Math.floor(totalTax);
		const taxPart = totalTax - taxWhole;

		const contractorNameRendered = isSoleTrader ? contactFullName : contractorNameForLetter;
		const preview = (s: string, max = 160) =>
			s.length <= max
				? JSON.stringify(s)
				: `${JSON.stringify(s.slice(0, max))}…(len=${s.length})`;
		this.logger.log(
			`[refund-doc-gen] docx data: input.contractor=${input.contractor == null ? 'missing' : 'present'} isSoleTrader=${String(isSoleTrader)} contractor_name→${preview(contractorNameRendered)} (from fullName=${preview(contractorLegalName)} title=${preview(contractorTitle)} code1c=${preview(String(input.contractor?.code1c ?? ''))}; ИП branch uses contact.fullName=${preview(contactFullName)})`,
		);

		return {
			current_date: this.getOutgoingLetterDateLocale(input),
			contact_person_position_inclined: isSoleTrader
				? 'Индивидуального предпринимателя'
				: contactPositionRp,
			contractor_name: contractorNameRendered,
			contact_person_inclined: isSoleTrader ? '' : contactFullNameRp,
			items_received_date: itemsReceivedDate,
			document_number: documentNumber,
			document_date: documentDateFormatted,
			items_plural: itemsPlural ? 'подошли следующие запчасти' : 'подошла следующая запчасть',
			on_positions_plural: itemsPlural ? 'данные позиции' : 'данную позицию',
			items,
			counter: first?.counter ?? 0,
			number: first?.number ?? '—',
			name: first?.name ?? '—',
			declaration: first?.declaration ?? '—',
			qty: first?.qty ?? 0,
			price: first?.price ?? 0,
			total_whole: totalWhole,
			total_decimal:
				totalPart === 0 ? '00' : String(Math.round(totalPart * 100)).padStart(2, '0'),
			tax_whole: taxWhole,
			tax_part: taxPart === 0 ? '00' : String(Math.round(taxPart * 100)).padStart(2, '0'),
			vat_rate: vatRate,
			contact_person_position: contactPosition,
			contact_person: contactFullName,
		};
	}

	private buildItemsRows(products: RefundRequestProductInput[]): Array<{
		counter: number;
		number: string;
		name: string;
		declaration: string;
		qty: number;
		price: number;
	}> {
		return products.map((p, index) => {
			const qty = p.qtyReturn ?? 0;
			const priceVal = Number(p.price) || 0;
			const price = Math.round(qty * priceVal * 100) / 100;
			return {
				counter: index + 1,
				number: p.article ?? '---',
				name: p.name ?? '---',
				declaration: p.gtd && p.gtd.trim() !== '' ? p.gtd.trim() : '---',
				qty,
				price,
			};
		});
	}

	private formatDateDmY(dateStr: string): string {
		if (!dateStr) return '';
		const d = this.parseDateYmd(dateStr);
		if (!d) return dateStr;
		const day = String(d.getDate()).padStart(2, '0');
		const month = String(d.getMonth() + 1).padStart(2, '0');
		const year = d.getFullYear();
		return `${day}.${month}.${year}`;
	}

	private parseDateYmd(dateStr: string): Date | null {
		const trimmed = dateStr.trim();
		const head = trimmed.split('T')[0];
		const match = head.match(/^(\d{4})-(\d{2})-(\d{2})/);
		if (match) {
			const [, y, m, d] = match;
			const date = new Date(Number(y), Number(m) - 1, Number(d));
			return isNaN(date.getTime()) ? null : date;
		}
		const dmy = trimmed.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
		if (dmy) {
			const date = new Date(Number(dmy[3]), Number(dmy[2]) - 1, Number(dmy[1]));
			return isNaN(date.getTime()) ? null : date;
		}
		const d = new Date(trimmed);
		return isNaN(d.getTime()) ? null : d;
	}

	private parseYear(dateStr: string): number {
		const d = this.parseDateYmd(dateStr);
		return d ? d.getFullYear() : new Date().getFullYear();
	}

	/** Строка «от «N» месяца YYYY г.» для шаблона — по календарю локальной зоны процесса, не UTC-день. */
	private getOutgoingLetterDateLocale(input: RefundRequestGenerateDocumentInput): string {
		const raw = input.letterDate;
		if (raw != null) {
			const d = raw instanceof Date ? raw : new Date(String(raw));
			if (!Number.isNaN(d.getTime())) {
				return this.formatLetterDateLocaleRu(d);
			}
		}
		return this.formatLetterDateLocaleRu(new Date());
	}

	private formatLetterDateLocaleRu(d: Date): string {
		const day = d.getDate();
		const monthYear = new Intl.DateTimeFormat('ru-RU', {
			month: 'long',
			year: 'numeric',
		}).format(d);
		return `«${day}» ${monthYear}`;
	}
}
