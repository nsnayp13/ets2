import { ChangeDetectionStrategy, Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-progress-bar',
	imports: [CommonModule],
	templateUrl: './progress-bar.component.html',
	styleUrl: './progress-bar.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressBarComponent implements OnChanges {
	@Input() progress = 20; // Значение прогресса (0-100)
	@Input() greenColor = 'bg-green-500'; // Цвет для 0-33%
	@Input() yellowColor = 'bg-yellow-500'; // Цвет для 34-66%
	@Input() redColor = 'bg-red-500'; // Цвет для 67-100%
	@Input() name = 'Прогресс бар';

	public greenWidth = '20%';
	public yellowWidth = '20%';
	public redWidth = '10%';

	ngOnChanges() {
		this.updateWidths();
	}

	private updateWidths() {
		this.greenWidth = this.progress >= 33 ? '33%' : `${this.progress}%`;
		this.yellowWidth =
			this.progress <= 33 ? '0%' : this.progress > 66 ? '33%' : `${this.progress - 33}%`;
		this.redWidth = this.progress > 66 ? `${this.progress - 66}%` : '20%';
	}
}
