import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { JsonPipe, NgForOf } from '@angular/common';

@Component({
	selector: 'ets-coordinates-image',
	standalone: true,
	imports: [NgForOf, JsonPipe],
	templateUrl: './coordinates-image.component.html',
	styleUrls: ['./coordinates-image.component.scss'],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CoordinatesImageComponent {
	@Input() coordinates: Array<{
		placemarkHeight?: number | null;
		placemarkWidth?: number | null;
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];

	// Включить эффект подсветки при наведении извне
	@Input() hover = true;

	// Все продукты для отрисовки «пустых» точек (без подсветки)
	@Input() products: Array<{
		id?: number | string | null;
		placemarkHeight?: number | null;
		placemarkWidth?: number | null;
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];

	// Активный продукт — чтобы подсветить соответствующую точку (фон)
	@Input() activeId: number | string | null = null;

	// Координаты наведения (подсветка бледно-розовым), без фиксации активного
	@Input() hoverCoordinates: Array<{
		placemarkX?: number | null;
		placemarkY?: number | null;
	}> = [];
}
