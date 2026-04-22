import {
	AfterContentInit,
	Component,
	ContentChildren,
	EventEmitter,
	Input,
	OnChanges,
	OnDestroy,
	OnInit,
	Output,
	QueryList,
} from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ControlViewComponent } from '../control-view/control-view.component';
import { ControlComponent } from '../control/control.component';

import { ControlInterface, ControlViewInterface, CONTROL_TEMPLATE } from '../interfaces';
import { CommonModule, KeyValuePipe, NgClass } from '@angular/common';
import { SafeHtmlPipe } from '../../../../../../shared/src/lib/pipes/safe-html.pipe';
import { TooltipModule } from 'primeng/tooltip';
import { NgControl, Validators } from '@angular/forms';

// Сохраняем ссылку на CONTROL_TEMPLATE для использования в декораторе
const CONTROL_TEMPLATE_TOKEN = CONTROL_TEMPLATE;

@Component({
	selector: 'lib-control-wrap',
	templateUrl: './control-wrap.component.html',
	styleUrls: ['./control-wrap.component.css'],
	imports: [CommonModule, KeyValuePipe, NgClass, SafeHtmlPipe, TooltipModule],
	standalone: true,
})
export class ControlWrapComponent implements OnInit, AfterContentInit, OnChanges, OnDestroy {
	@Input() editMode!: boolean;
	@Input() errors: any = [];
	@Input() rules: any;
	@Input() rulesMessageVisible = true;
	@Input() label!: string;
	@Input() description!: string;
	/** Пометить поле как обязательное (показывает индикатор "*" у label) */
	@Input() required = false;
	/**
	 * Определяем required автоматически по валидаторам вложенного FormControl/NgModel,
	 * чтобы не дублировать [required] в каждом шаблоне формы.
	 */
	projectedControlRequired = false;
	private hasProjectedControlView = false;
	/** Скрыть индикатор "*" возле label даже для required-полей */
	@Input() hideRequiredIndicator = false;
	/** Показать tooltip-текст при наведении на индикатор "*" */
	@Input() showRequiredIndicatorText = false;
	/** Кастомный текст tooltip для индикатора "*" */
	@Input() requiredIndicatorText = 'Обязательное поле';
	/** Скрыть строку ошибки "обязательное поле" под контролом (по умолчанию скрыта глобально) */
	@Input() hideRequiredErrorMessage = true;
	@Output() editModeChange = new EventEmitter<boolean>();
	@Input() infoText!: string;
	@Input() labelTooltip?: string;
	@Input() labelTooltipPosition: 'top' | 'bottom' | 'left' | 'right' = 'right';

	@Input() history!: {
		entityName: string;
		entityId: number;
		entityKey: string;
	} | null;

	uniqKey =
		Math.floor(Math.random() * Math.floor(99999)) +
		'' +
		Math.floor(Math.random() * Math.floor(99999));

	withAnimationOptionsVisible = false;

	$unsubscribe = new Subject<void>();

	@ContentChildren(CONTROL_TEMPLATE_TOKEN, { descendants: true })
	controls!: QueryList<ControlInterface | ControlViewInterface>;
	@ContentChildren(NgControl, { descendants: true }) ngControls!: QueryList<NgControl>;

	// @ViewChild('container', { read: ViewContainerRef })
	// container: ViewContainerRef;

	rulesMessages = {
		edit: false,
	};

	historyText!: string;

	// constructor(private http: HttpClient) {}

	// getParamHistory(historyParams) {
	// 	const httpHeaders = new HttpHeaders({ 'Content-Type': 'text/plain' });
	// 	return this.http.post<any>(
	// 		globals.baseURI + '/client/getParamHistory',
	// 		{
	// 			...historyParams,
	// 		},
	// 		{
	// 			headers: httpHeaders,
	// 		},
	// 	);
	// }

	ngOnInit(): void {
		if (this.history) {
			// this.getParamHistory(this.history).subscribe(data => {
			// 	this.historyText = data.response.data.text;
			// });
		}
	}

	ngOnDestroy() {
		this.$unsubscribe.next();
		this.$unsubscribe.complete();
	}

	ngOnChanges(changes: { editMode: any }) {
		if (changes.editMode && this.controls) {
			this.subscribeToControls(this.getControls(this.controls));
		}
	}

	toggleWithAnimationOptions() {
		this.withAnimationOptionsVisible = !this.withAnimationOptionsVisible;
	}

	getControls(controls: QueryList<ControlInterface | ControlViewInterface>) {
		return controls.toArray();
	}

	showErrorEditMessage() {
		this.rulesMessages.edit = true;
		setTimeout(() => (this.rulesMessages.edit = false), 3000);
	}

	setEditMode(editMode: boolean) {
		this.editMode = editMode;
		this.editModeChange.emit(editMode);
		this.subscribeToControls(this.getControls(this.controls));
	}

	subscribeToControls(controls: any[]) {
		this.hasProjectedControlView = controls.some(control => control instanceof ControlViewComponent);

		// console.log(controls);
		controls.map(control => {
			if (control instanceof ControlViewComponent) {
				control.setVisible(!this.editMode);
				control.clickedToEdit
					.pipe(takeUntil(this.$unsubscribe))
					.subscribe((data: boolean) => {
						if ((this.rules && this.rules.edit) || !this.rules) {
							this.setEditMode(data);
						} else {
							this.showErrorEditMessage();
						}
					});
			} else if (control instanceof ControlComponent) {
				control.setVisible(this.editMode);
				if (control.visible) {
					setTimeout(() => control.focus(), 0);
				}
			}
		});
	}

	get showRequiredIndicatorInCurrentMode(): boolean {
		// Упрощенная логика: индикатор обязательности виден во всех режимах.
		return true;
	}

	ngAfterContentInit() {
		this.subscribeToNgControls();
		this.controls.changes.subscribe(controls => {
			this.subscribeToControls(this.getControls(controls));
		});
		this.subscribeToControls(this.getControls(this.controls));
	}

	private subscribeToNgControls(): void {
		this.recomputeProjectedRequired();

		this.ngControls?.changes.pipe(takeUntil(this.$unsubscribe)).subscribe(() => {
			this.recomputeProjectedRequired();
			this.bindNgControlStatusChanges();
		});

		this.bindNgControlStatusChanges();
	}

	private bindNgControlStatusChanges(): void {
		this.ngControls?.forEach(ngControl => {
			ngControl.control?.statusChanges
				?.pipe(takeUntil(this.$unsubscribe))
				.subscribe(() => this.recomputeProjectedRequired());
		});
	}

	private recomputeProjectedRequired(): void {
		this.projectedControlRequired =
			this.ngControls?.some(ngControl => {
				const control = ngControl.control;
				if (!control) {
					return false;
				}

				if (typeof control.hasValidator === 'function') {
					return (
						control.hasValidator(Validators.required) ||
						control.hasValidator(Validators.requiredTrue)
					);
				}

				return false;
			}) ?? false;
	}

	isHiddenRequiredMessage(item: { key: unknown; value: unknown } | null | undefined): boolean {
		if (!this.hideRequiredErrorMessage) {
			return false;
		}

		if (item?.key === 'required') {
			return true;
		}

		if (typeof item?.value !== 'string') {
			return false;
		}

		const normalizedMessage = item.value.trim().toLowerCase();
		return normalizedMessage === 'обязательное поле';
	}
}
