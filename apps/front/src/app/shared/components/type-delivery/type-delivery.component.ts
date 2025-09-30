import {
	ChangeDetectionStrategy,
	Component,
	EventEmitter,
	Input,
	Output,
	signal,
	computed,
	OnChanges,
} from '@angular/core';
import { NgIf, NgClass } from '@angular/common';
import { OfferCalculated } from '@common/back-gql/graphql';
import { OffersFacade } from '../../facades/offers.facade';

@Component({
	selector: 'ets-type-delivery',
	standalone: true,
	imports: [NgIf, NgClass],
	templateUrl: './type-delivery.component.html',
	styleUrl: './type-delivery.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeDeliveryComponent implements OnChanges {
	@Input() offer!: OfferCalculated;
	// 'update' — обновляет в сторе; 'no-update' — только локально и через (changed)
	@Input() mode: 'update' | 'no-update' = 'update';
	// Вариант отображения: переключатель или бейдж
	@Input() variant: 'toggle' | 'badge' = 'toggle';
	// Кастомизация классов (по умолчанию соответствуют текущим стилям)
	@Input() containerClass = 'delivery-toggle flex items-center mr-2 bg-gray-200 rounded-md p-1';
	@Input() sectionBaseClass = 'delivery-section flex items-center px-2 py-1 rounded-md';
	@Input() activeClass = 'active';
	@Input() inactiveClass = 'inactive';
	@Input() badgeClass = 'delivery-badge';
	@Output() changed = new EventEmitter<'avia' | 'truck'>();
	// Всегда эмитим выбранный тип наружу для синхронизации родителя
	@Output() selected = new EventEmitter<'avia' | 'truck'>();

	readonly currentType = signal<'avia' | 'truck'>('truck');

	availableTypes = computed(() => {
		const types: Array<'avia' | 'truck'> = [];
		if (this.offer?.delivery?.srok != null && this.offer.delivery.srok > 0) types.push('truck');
		if (this.offer?.delivery?.aviaSrok != null && this.offer.delivery.aviaSrok > 0)
			types.push('avia');
		return types;
	});

	constructor(private offersFacade: OffersFacade) {}

	ngOnChanges() {
		// Если товар в корзине — инициализируем из basketItem.avia, иначе по доступности
		if (this.offer?.basketItem?.id) {
			this.currentType.set(this.offer.basketItem?.avia ? 'avia' : 'truck');
			this.selected.emit(this.currentType());
			return;
		}
		const types = this.availableTypes();
		if (types.includes('truck')) this.currentType.set('truck');
		else if (types.includes('avia')) this.currentType.set('avia');
		this.selected.emit(this.currentType());
	}

	get hasBoth(): boolean {
		const t = this.availableTypes();
		return t.includes('truck') && t.includes('avia');
	}

	onToggle() {
		if (!this.hasBoth) return;
		const next: 'avia' | 'truck' = this.currentType() === 'avia' ? 'truck' : 'avia';
		this.currentType.set(next);
		this.selected.emit(next);
		if (this.mode === 'update') {
			const avia = next === 'avia';
			this.offersFacade.updateDeliveryType(this.offer, avia);
		} else {
			this.changed.emit(next);
		}
	}

	// Утилиты для родителя (через @ViewChild)
	public getCurrentType(): 'avia' | 'truck' {
		return this.currentType();
	}

	public getAvia(): boolean {
		return this.currentType() === 'avia';
	}
}
