import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'lib-dv-table',
	imports: [CommonModule, FormsModule, LucideAngularModule],
	templateUrl: './div-table.component.html',
	styleUrl: './div-table.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DivTableComponent {
	tableTitle = '';

	headers = ['Имя', 'Возраст', 'Город', 'Прогресс'];

	data = [
		['Андрей', 28, 'Москва'],
	];

	progressData = [80, 45, 60, 90]; // Процент выполнения (для прогресса)

	borderColor = '#007bff';
	tableHeight = '400px';

	filterText = '';
	sortColumnIndex: number | null = null;
	sortDirection: 'asc' | 'desc' = 'asc';

	hiddenColumns: number[] = [];
	hiddenRows: number[] = [];
	selectedColumn!: number;
	selectedRow!: number;

	// Генерация CSS-сеток для колонок
	get gridColumns() {
		const visibleColumns = this.headers.length - this.hiddenColumns.length + 1; // +1 для прогресса
		return `repeat(${visibleColumns}, minmax(0, 1fr))`;
	}

	get filteredData() {
		return this.data.filter(row =>
			row.some(cell => cell.toString().toLowerCase().includes(this.filterText.toLowerCase())),
		);
	}

	sortColumn(index: number) {
		if (this.sortColumnIndex === index) {
			this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			this.sortColumnIndex = index;
			this.sortDirection = 'asc';
		}

		this.data.sort((a, b) => {
			const valA = a[index];
			const valB = b[index];

			if (typeof valA === 'number' && typeof valB === 'number') {
				return this.sortDirection === 'asc' ? valA - valB : valB - valA;
			}

			return this.sortDirection === 'asc'
				? valA.toString().localeCompare(valB.toString())
				: valB.toString().localeCompare(valA.toString());
		});
	}

	getRowIndexes(): number[] {
		return Array.from({ length: this.data.length }, (_, i) => i);
	}
}
