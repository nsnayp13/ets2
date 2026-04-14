import { Injectable, Logger } from '@nestjs/common';
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { promises as fs } from 'node:fs';
import { join as pathJoin, resolve as pathResolve, isAbsolute as pathIsAbsolute } from 'path';
import { randomUUID } from 'crypto';
import archiver from 'archiver';
import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { CoreConfig } from '@ets/config';
import type { RefundRequestGenerateDocumentInput } from './model/generate-refund-document/refund-request-generate-document.input';
import type { RefundRequestProductInput } from './model/generate-refund-document/refund-request-product.input';

/** Пути к шаблону Word (от корня репозитория или от apps/back) */
const TEMPLATE_REL_PATHS = [
	'apps/back/refund-templates/refund_template.docx',
	'refund-templates/refund_template.docx',
];

const DOCX_NAME = 'Возврат_ЕТС.docx';
const TXT_NAME = 'Возврат_ЕТС.txt';
const QUALITY_REASON_ID = 2;
const QUALITY_APPROVAL_DOC_NAME = 'Заявление_на_согласование_возврата.docx';
const QUALITY_APPROVAL_FALLBACK_NAME = 'Заявление_на_согласование_возврата.txt';
const QUALITY_BEFORE_ATTACHMENT_NAME = 'Приложение_Качество_до_установки.txt';
const QUALITY_AFTER_ATTACHMENT_NAME = 'Приложение_Качество_после_установки.txt';
const BRAND_TEMPLATE_ARCHIVE_PREFIX = 'Бланк_производителя_';

type ArchiveEntry = {
	name: string;
	content: Buffer | string;
};

@Injectable()
export class RefundDocumentGenerateService {
	private readonly logger = new Logger(RefundDocumentGenerateService.name);

	constructor(private readonly coreConfig: CoreConfig) {}

	/**
	 * Генерирует документы по данным формы, упаковывает в zip,
	 * сохраняет в uploads/refund/tmp (FOLDER_NAS/uploads/refund/tmp) и возвращает token для скачивания.
	 * В архив кладётся заполненный Word (если шаблон есть) и текстовый файл.
	 */
	async generate(input: RefundRequestGenerateDocumentInput): Promise<string> {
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

		this.logger.log(`Generated refund documents zip: ${zipPath}`);
		return token;
	}

	private async buildArchiveEntries(
		input: RefundRequestGenerateDocumentInput,
	): Promise<ArchiveEntry[]> {
		const entries: ArchiveEntry[] = [];
		const txtContent = this.buildTxtContent(input);
		entries.push({ name: TXT_NAME, content: txtContent });

		const templatePath = this.resolveTemplatePath();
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
			this.logger.debug('Refund Word template not found, only .txt added to zip');
		}

		if (input.reasonId === QUALITY_REASON_ID) {
			const approvalTemplate = await this.readOptionalTemplate([
				'apps/back/refund-templates/quality/quality_approval_form.docx',
				'apps/back/refund-templates/quality/approval_form.docx',
				'refund-templates/quality/quality_approval_form.docx',
				'refund-templates/quality/approval_form.docx',
			]);
			if (approvalTemplate) {
				entries.push({
					name: QUALITY_APPROVAL_DOC_NAME,
					content: approvalTemplate.content,
				});
			} else {
				entries.push({
					name: QUALITY_APPROVAL_FALLBACK_NAME,
					content:
						'Шаблон заявления на согласование возврата отсутствует. Добавьте DOCX в refund-templates/quality/approval_form.docx',
				});
			}

			if (input.qualitySubtype === 'before_installation') {
				entries.push({
					name: QUALITY_BEFORE_ATTACHMENT_NAME,
					content: [
						'Ветка: Качество до установки.',
						'Приложите дополнительные фото до установки.',
					].join('\r\n'),
				});
			}

			if (input.qualitySubtype === 'after_installation') {
				entries.push({
					name: QUALITY_AFTER_ATTACHMENT_NAME,
					content: [
						'Ветка: Качество после установки.',
						'Приложите дополнительные фото после установки.',
						'Приложите дополнительные документы после установки.',
					].join('\r\n'),
				});
			}
		}

		const brandCode = String(input.brand ?? '').trim();
		if (brandCode) {
			const brandTemplate = await this.readOptionalTemplate([
				`apps/back/refund-templates/brands/${this.normalizeTemplateName(brandCode)}.docx`,
				`refund-templates/brands/${this.normalizeTemplateName(brandCode)}.docx`,
				`apps/back/refund-templates/brands/${brandCode}.docx`,
				`refund-templates/brands/${brandCode}.docx`,
			]);
			if (brandTemplate) {
				entries.push({
					name: `${BRAND_TEMPLATE_ARCHIVE_PREFIX}${this.normalizeTemplateName(brandCode)}.docx`,
					content: brandTemplate.content,
				});
			}
		}

		return entries;
	}

	/** Путь к шаблону refund_template.docx (как в siteapi) */
	private resolveTemplatePath(): string | null {
		const cwd = process.cwd();
		for (const rel of TEMPLATE_REL_PATHS) {
			const candidate = pathJoin(cwd, rel);
			if (existsSync(candidate)) {
				return candidate;
			}
		}
		return null;
	}

	private async readOptionalTemplate(
		relativePaths: string[],
	): Promise<{ path: string; content: Buffer } | null> {
		const cwd = process.cwd();
		for (const rel of relativePaths) {
			const candidate = pathJoin(cwd, rel);
			if (!existsSync(candidate)) {
				continue;
			}
			try {
				return { path: candidate, content: await fs.readFile(candidate) };
			} catch (error) {
				this.logger.warn(
					`Cannot read refund template ${candidate}: ${
						error instanceof Error ? error.message : String(error)
					}`,
				);
			}
		}

		return null;
	}

	private normalizeTemplateName(value: string): string {
		return value
			.toLowerCase()
			.replace(/\s+/g, '_')
			.replace(/[^a-zа-я0-9_()-]/gi, '');
	}

	/**
	 * Заполняет шаблон Word теми же переменными, что и в siteapi RefundService::createDocument.
	 * Шаблон должен содержать плейсхолдеры ${...} и строку таблицы с ${#items} ... ${/items}.
	 */
	private fillWordTemplate(
		templatePath: string,
		input: RefundRequestGenerateDocumentInput,
	): Buffer | null {
		const content = readFileSync(templatePath, 'binary');
		const zip = new PizZip(content);
		const doc = new Docxtemplater(zip, {
			paragraphLoop: true,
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

	/**
	 * Данные для шаблона Word — те же поля, что в siteapi RefundService::createDocument / addTable.
	 * Все значения — примитивы (строки/числа), без undefined.
	 */
	private buildTemplateData(
		input: RefundRequestGenerateDocumentInput,
	): Record<string, string | number | Array<Record<string, string | number>>> {
		const contractorName = String(input.contractor?.title ?? input.contractor?.code1c ?? '');
		const isSoleTrader = contractorName.indexOf('Индивидуальный предприниматель') !== -1;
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

		const products = input.products ?? [];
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

		return {
			current_date: this.getCurrentDateLocale(),
			contact_person_position_inclined: isSoleTrader
				? 'Индивидуального предпринимателя'
				: contactPositionRp,
			contractor_name: isSoleTrader ? contactFullName : contractorName,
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
		const iso = dateStr.split('T')[0];
		const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
		if (match) {
			const [, y, m, d] = match;
			const date = new Date(Number(y), Number(m) - 1, Number(d));
			return isNaN(date.getTime()) ? null : date;
		}
		const d = new Date(dateStr);
		return isNaN(d.getTime()) ? null : d;
	}

	private parseYear(dateStr: string): number {
		const d = this.parseDateYmd(dateStr);
		return d ? d.getFullYear() : new Date().getFullYear();
	}

	private getCurrentDateLocale(): string {
		const d = new Date();
		const day = d.getDate();
		const monthYear = new Intl.DateTimeFormat('ru-RU', {
			month: 'long',
			year: 'numeric',
		}).format(d);
		return `«${day}» ${monthYear}`;
	}

	private buildTxtContent(input: RefundRequestGenerateDocumentInput): string {
		const lines: string[] = [
			'Заявка на возврат',
			'',
			`Контрагент: ${input.contractor?.title ?? input.contractor?.code1c ?? '—'}`,
			`Код 1С: ${input.contractor?.code1c ?? '—'}`,
			'',
			`Документ УПД: ${input.document?.documentNumber ?? '—'} от ${input.document?.documentDate ?? '—'}`,
			'',
			`Контактное лицо: ${input.contact?.fullName ?? '—'}`,
			`Должность: ${input.contact?.position ?? '—'}`,
			'',
			`Причина возврата: ${input.reasonId === 1 ? 'Нет потребности' : input.reasonId === 2 ? 'Качество' : '—'}`,
			input.reasonId === QUALITY_REASON_ID
				? `Подтип качества: ${
						input.qualitySubtype === 'before_installation'
							? 'До установки'
							: input.qualitySubtype === 'after_installation'
								? 'После установки'
								: '—'
					}`
				: '',
			input.brand ? `Производитель (бренд): ${input.brand}` : '',
			'',
			'Позиции для возврата:',
			'—'.repeat(60),
		];

		const header = 'Артикул\tНаименование\tКуплено шт\tК возврату шт\tЦена';
		lines.push(header);
		for (const p of input.products ?? []) {
			lines.push(
				[
					p.article ?? '—',
					p.name ?? '—',
					String(p.qtyPurchased ?? 0),
					String(p.qtyReturn ?? 0),
					p.price != null ? String(p.price) : '—',
				].join('\t'),
			);
		}
		return lines.filter(Boolean).join('\r\n');
	}
}
