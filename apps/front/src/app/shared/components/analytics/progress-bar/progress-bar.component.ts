import {ChangeDetectionStrategy, Component, Input, OnChanges} from '@angular/core';
import {CommonModule} from '@angular/common';

@Component({
  selector: 'ets-progress-bar',
  imports: [CommonModule],
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressBarComponent implements OnChanges {
  @Input() name = 'Прогресс бар'; // Название
  @Input() width = '100%'; // Общая ширина

  // Значения для каждой зоны
  @Input() greenValue = 20;
  @Input() yellowValue = 7;
  @Input() redValue = 33;

  // Ширина каждой полоски (в процентах от всей ширины)
  greenWidth = '33%';
  yellowWidth = '33%';
  redWidth = '33%';

  // Цвета
  @Input() greenColor = 'bg-green-300';
  @Input() yellowColor = 'bg-yellow-300';
  @Input() redColor = 'bg-red-300';

  ngOnChanges() {
    this.validateWidths();
  }

  private validateWidths() {
    // Ограничиваем каждую полосу максимумом 33% и суммарную ширину до 100%
    const total = 300//this.greenValue + this.yellowValue + this.redValue;
    let remainingWidth = 100;

    // Вычисляем ширину для каждой полоски с учетом пропорций
    this.greenWidth = this.calculateWidth(this.greenValue, total, remainingWidth);
    remainingWidth -= parseFloat(this.greenWidth);

    this.yellowWidth = this.calculateWidth(this.yellowValue, total, remainingWidth);
    remainingWidth -= parseFloat(this.yellowWidth);

    this.redWidth = this.calculateWidth(this.redValue, total, remainingWidth);
  }

  private calculateWidth(value: number, total: number, remainingWidth: number): string {
    const maxWidth = Math.min(33.3, remainingWidth); // Максимальная ширина для каждой полоски
    const width = (value / total) * 100; // Пропорциональная ширина
    // return `${Math.min(width, maxWidth)}%`;
    return width > 0 ? `${Math.min(width, maxWidth)}%` : '20px'; // Минимум 5px

  }

  getRoundedValue(value: number): string {
    return value > 0 ? value.toFixed(1) : '0'; // Округление до 1 знака
  }
}
