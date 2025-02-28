import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TableColumn } from '@app/shared/components/table/table.types';
import { NumberFormatPipe } from '@app/shared/pipe/number-format.pipe';


@Component({
	selector: 'ets-table',
	imports: [CommonModule, NumberFormatPipe],
	templateUrl: './table.component.html',
	styleUrl: './table.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableComponent {
	/**
	 * Данные для отображения в таблице.
	 */
	@Input() data: any[] = [];
	@Input() colorBorder = ''; // Начальный цвет (можно задать по умолчанию)
  @Input() numberColumnsFormat: string[] = []; // Поля, к которым применяется numberFormat

	/**
	 * Конфигурация колонок.
	 */
	@Input() columns: TableColumn[] = [];

	/**
	 * Названия строк.
	 */
	@Input() rowNames: string[] = [];

	/**
	 * Конфигурация колонки с названиями строк.
	 */
	@Input() rowNameColumn: TableColumn = {
		key: 'rowName',
		header: 'Row Name', // Заголовок колонки с названиями строк
	};

	/**
	 * Получает значение для отображения в ячейке таблицы.
	 * @param row - Строка данных.
	 * @param column - Конфигурация колонки.
	 * @returns {string} - Значение для отображения.
	 */
	getValue(row: any, column: TableColumn): string {
		if (column.key === 'rowName') {
			return this.rowNames[this.data.indexOf(row)]; // Возвращаем название строки
		}
		const value = row[column.key];
		return column.format ? column.format(value) : value;
	}

	/**
	 * Получает стили для колонки.
	 * @param column - Конфигурация колонки.
	 * @returns {Object} - Объект стилей.
	 */
	getColumnStyles(column: TableColumn): { [key: string]: string } {
		return {
			width: column.width || 'auto', // Используем указанную ширину или 'auto'
		};
	}

	get borderClass() {
		return `${this.colorBorder}`;
	}

	isNumberColumn(column: any): boolean {
		return this.numberColumnsFormat.includes(column);
	}
}
