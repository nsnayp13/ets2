import {
	ChangeDetectionStrategy,
	ChangeDetectorRef,
	Component,
	OnInit,
	inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	FormArray,
	FormBuilder,
	FormControl,
	FormGroup,
	FormsModule,
	ReactiveFormsModule,
	Validators,
} from '@angular/forms';
import { Checkbox } from 'primeng/checkbox';
import { Card } from 'primeng/card';
import { InputNumber } from 'primeng/inputnumber';
import { Select } from 'primeng/select';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { AddArticleListComponent } from '../add-article-list/add-article-list.component';
import { ButtonModule } from 'primeng/button';
import { LoyaltyStatFormActionsComponent } from './loyalty-stat-form-actions.component';
import { PhotoGalleryFieldComponent } from '../../../../../shared/components/photo-gallery-field/photo-gallery-field.component';

interface ProductType {
	name: string;
	code: string;
}

interface ArticleOption {
	name: string;
	code: string;
}

interface ParameterOption {
	name: string;
	value: string;
}

@Component({
	selector: 'ets-add-loyalty-stat',
	imports: [
		CommonModule,
		ReactiveFormsModule,
		FormsModule,
		Checkbox,
		Card,
		InputNumber,
		Select,
		InputTextModule,
		TextareaModule,
		AddArticleListComponent,
		ButtonModule,
		LoyaltyStatFormActionsComponent,
		PhotoGalleryFieldComponent,
	],
	templateUrl: './add-loyalty-stat.component.html',
	styleUrl: './add-loyalty-stat.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddLoyaltyStatComponent implements OnInit {
	private readonly fb = inject(FormBuilder);
	private readonly cdr = inject(ChangeDetectorRef);

	productForm!: FormGroup;
	fieldEditModes: Record<string, boolean> = {};
	private originalValues: Record<string, unknown> = {};

	productTypes: ProductType[] = [
		{ name: 'Одежда', code: '1' },
		{ name: 'Спецодежда', code: '2' },
		{ name: 'Аксессуары', code: '3' },
		{ name: 'Инструмент', code: '4' },
	];

	articleOptions: ArticleOption[] = [
		{ name: 'Артикул 001', code: 'ART001' },
		{ name: 'Артикул 002', code: 'ART002' },
		{ name: 'Артикул 003', code: 'ART003' },
		{ name: 'Артикул 004', code: 'ART004' },
		{ name: 'Артикул 005', code: 'ART005' },
		{ name: 'Артикул 006', code: 'ART006' },
		{ name: 'Артикул 007', code: 'ART007' },
		{ name: 'Артикул 008', code: 'ART008' },
	];

	parameterOptions: ParameterOption[] = [
		{ name: 'Размер: S', value: 'size_s' },
		{ name: 'Размер: M', value: 'size_m' },
		{ name: 'Размер: L', value: 'size_l' },
		{ name: 'Размер: XL', value: 'size_xl' },
		{ name: 'Цвет: Красный', value: 'color_red' },
		{ name: 'Цвет: Синий', value: 'color_blue' },
		{ name: 'Цвет: Черный', value: 'color_black' },
		{ name: 'Цвет: Белый', value: 'color_white' },
		{ name: 'Материал: Хлопок', value: 'material_cotton' },
		{ name: 'Материал: Шерсть', value: 'material_wool' },
		{ name: 'Материал: Синтетика', value: 'material_synthetic' },
		{ name: 'Вес: Легкий', value: 'weight_light' },
		{ name: 'Вес: Средний', value: 'weight_medium' },
		{ name: 'Вес: Тяжелый', value: 'weight_heavy' },
	];

	constructor() {
		// Инициализация реактивной формы товара
		this.productForm = this.fb.group({
			name: ['', Validators.required],
			ownProduction: [false],
			inBonusProgram: [false],
			onOrder: [false],
			priceInPoints: [0, [Validators.min(0)]],
			inSumPromotion: [false],
			minSumInCart: [0, [Validators.min(0)]],
			description: [''],
			maxQuantity: [null, [Validators.min(1)]],
			type: [null, Validators.required],
			articles: this.fb.array([]), // FormArray для артикулов
			// Контрол для загрузки файлов (картинок)
			fileIds: [null],
		});
	}

	get articlesArray(): FormArray {
		return this.productForm.get('articles') as FormArray;
	}

	get fileIdsControl(): FormControl {
		return this.productForm.get('fileIds') as FormControl;
	}

	createArticleGroup(): FormGroup {
		return this.fb.group({
			article: [null, Validators.required],
			parameter: [null],
		});
	}

	onAddArticle(): void {
		this.articlesArray.push(this.createArticleGroup());

		// this.messageService.add({
		//   severity: 'info',
		//   summary: 'Добавлен артикул',
		//   detail: 'Вы можете настроить новый артикул',
		//   life: 3000
		// });

		// Отмечаем форму как измененную
		this.productForm.markAsDirty();
		this.cdr.detectChanges();
	}

	onRemoveArticle(index: number): void {
		if (this.articlesArray.length > 0 && index >= 0 && index < this.articlesArray.length) {
			const confirmed = window.confirm('Вы уверены, что хотите удалить этот артикул?');

			if (confirmed) {
				this.articlesArray.removeAt(index);

				// this.messageService.add({
				//   severity: 'warn',
				//   summary: 'Удален артикул',
				//   detail: 'Артикул успешно удален',
				//   life: 3000
				// });

				// Отмечаем форму как измененную
				this.productForm.markAsDirty();
				this.cdr.markForCheck();
			}
		}
	}

	ngOnInit() {
		// Логика для отключения чекбокса "Под заказ" при включенной бонусной программе
		this.productForm.get('inBonusProgram')?.valueChanges.subscribe(value => {
			const onOrderControl = this.productForm.get('onOrder');
			if (value) {
				onOrderControl?.disable();
				onOrderControl?.setValue(false);
			} else {
				onOrderControl?.enable();
			}
		});
	}

	onSubmit() {
		if (this.productForm.valid) {
			// Здесь обычно отправка данных на сервер
			// const formData = { ...this.productForm.value };
			alert('Форма успешно отправлена!');
		} else {
			this.markFormGroupTouched(this.productForm);
		}
	}

	onCancel(): void {
		this.productForm.reset();
		// Сбрасываем режимы редактирования всех полей
		this.fieldEditModes = {};
		this.originalValues = {};
		this.cdr.markForCheck();
	}

	private markFormGroupTouched(formGroup: FormGroup) {
		Object.values(formGroup.controls).forEach(control => {
			control.markAsTouched();
			if (control instanceof FormGroup) {
				this.markFormGroupTouched(control);
			}
		});
	}

	// Добавление фотографий
	isFieldInEditMode(fieldName: string): boolean {
		return !!this.fieldEditModes[fieldName];
	}

	onFieldEditModeChange(fieldName: string, isEdit: boolean): void {
		if (isEdit) {
			const control = this.productForm?.get(fieldName);
			if (control) this.originalValues[fieldName] = control.value;
		}
		this.fieldEditModes[fieldName] = isEdit;
		this.cdr.markForCheck();
	}

	onFieldCancel(fieldName: string): void {
		const control = this.productForm?.get(fieldName);
		if (control && this.originalValues[fieldName] !== undefined) {
			control.setValue(this.originalValues[fieldName], { emitEvent: false });
			control.markAsPristine();
			control.markAsUntouched();
		}
		this.fieldEditModes[fieldName] = false;
		delete this.originalValues[fieldName];
		this.cdr.markForCheck();
	}
}
