import { Injectable, Logger } from '@nestjs/common';
import { TextractClient, AnalyzeDocumentCommand } from '@aws-sdk/client-textract';
import { CoreConfig } from '@ets/config';

/**
 * AWS Textract Service
 *
 * @description Сервис для извлечения текста и таблиц из изображений через AWS Textract API
 */
@Injectable()
export class AwsTextractService {
	private readonly logger = new Logger(AwsTextractService.name);
	private readonly textractClient: TextractClient | null = null;

	constructor(private readonly coreConfig: CoreConfig) {
		// Инициализируем клиент только если есть credentials
		if (coreConfig.awsAccessKeyId && coreConfig.awsSecretAccessKey && coreConfig.awsRegion) {
			this.textractClient = new TextractClient({
				region: coreConfig.awsRegion,
				credentials: {
					accessKeyId: coreConfig.awsAccessKeyId,
					secretAccessKey: coreConfig.awsSecretAccessKey,
				},
			});
			this.logger.log('AWS Textract client initialized');
		} else {
			this.logger.warn(
				'AWS Textract credentials not configured. Image processing will be skipped.',
			);
		}
	}

	/**
	 * Извлечь текст и таблицы из изображения
	 *
	 * @param imageBuffer Буфер с изображением
	 * @returns Текст и таблицы, извлеченные из изображения
	 */
	async extractTablesFromImage(imageBuffer: Buffer): Promise<{
		text: string;
		tables: Array<Array<Array<string>>>;
	}> {
		if (!this.textractClient) {
			throw new Error(
				'AWS Textract client not initialized. Please configure AWS credentials.',
			);
		}

		try {
			this.logger.debug(`Extracting tables from image (size: ${imageBuffer.length} bytes)`);

			const command = new AnalyzeDocumentCommand({
				Document: {
					Bytes: imageBuffer,
				},
				FeatureTypes: ['TABLES', 'FORMS'], // Извлекаем таблицы и формы
			});

			const response = await this.textractClient.send(command);

			// Парсим результат
			const blocks = response.Blocks || [];
			const text = this.extractText(blocks);
			const tables = this.extractTables(blocks);

			this.logger.debug(
				`Extracted ${tables.length} tables and ${text.length} characters of text`,
			);

			return { text, tables };
		} catch (error) {
			this.logger.error('Error extracting tables from image:', error);
			throw error;
		}
	}

	/**
	 * Извлечь весь текст из блоков
	 */
	private extractText(blocks: any[]): string {
		const textBlocks = blocks.filter(block => block.BlockType === 'LINE');
		return textBlocks.map(block => block.Text || '').join('\n');
	}

	/**
	 * Извлечь таблицы из блоков
	 */
	private extractTables(blocks: any[]): Array<Array<Array<string>>> {
		const tables: Array<Array<Array<string>>> = [];

		// Находим все блоки таблиц
		const tableBlocks = blocks.filter(block => block.BlockType === 'TABLE');

		for (const tableBlock of tableBlocks) {
			const table: Array<Array<string>> = [];
			const relationships = tableBlock.Relationships || [];

			// Находим все ячейки таблицы
			const cellIds: string[] = [];
			for (const relationship of relationships) {
				if (relationship.Type === 'CHILD') {
					cellIds.push(...(relationship.Ids || []));
				}
			}

			// Группируем ячейки по строкам
			const cells = blocks.filter(block => cellIds.includes(block.Id));
			const rowMap = new Map<number, Array<{ text: string; column: number }>>();

			for (const cell of cells) {
				const rowIndex = cell.RowIndex || 0;
				const columnIndex = cell.ColumnIndex || 0;
				const cellText = this.getCellText(cell, blocks);

				if (!rowMap.has(rowIndex)) {
					rowMap.set(rowIndex, []);
				}
				const row = rowMap.get(rowIndex);
				if (row) {
					row.push({ text: cellText, column: columnIndex });
				}
			}

			// Сортируем строки и создаем таблицу
			const sortedRows = Array.from(rowMap.keys()).sort((a, b) => a - b);
			for (const rowIndex of sortedRows) {
				const rowCells = rowMap.get(rowIndex);
				if (rowCells) {
					rowCells.sort((a, b) => a.column - b.column);
					table.push(rowCells.map(cell => cell.text));
				}
			}

			if (table.length > 0) {
				tables.push(table);
			}
		}

		return tables;
	}

	/**
	 * Получить текст из ячейки таблицы
	 */
	private getCellText(cell: any, blocks: any[]): string {
		const relationships = cell.Relationships || [];
		const wordIds: string[] = [];

		for (const relationship of relationships) {
			if (relationship.Type === 'CHILD') {
				wordIds.push(...(relationship.Ids || []));
			}
		}

		const words = blocks.filter(block => wordIds.includes(block.Id));
		return words
			.map(word => word.Text || '')
			.join(' ')
			.trim();
	}
}
