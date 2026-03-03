import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { NgClass, NgForOf } from '@angular/common';

@Component({
	selector: 'ets-coordinates-image',
	standalone: true,
	imports: [NgForOf, NgClass],
	templateUrl: './coordinates-image.component.html',
	styleUrls: ['./coordinates-image.component.css'],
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

	// Все продукты для отрисовки точек (цвет по actionType: куплен=зелёный, пробит=синий, иначе серый; активный подсвечивается красным через coordinates)
	@Input() products: Array<{
		id?: number | string | null;
		actionType?: 'ORDER' | 'HIT' | null;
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

	/** Класс точки по статусу: куплен (зелёный), пробит (синий), активный (красный), иначе серый */
	getDotClass(p: (typeof this.products)[number]): string {
		const id = p?.id != null ? Number(p.id) : null;
		if (this.activeId != null && id !== null && id === Number(this.activeId)) {
			return 'dot--active';
		}
		if (p?.actionType === 'ORDER') return 'dot--order';
		if (p?.actionType === 'HIT') return 'dot--hit';
		return 'dot--default';
	}
}
