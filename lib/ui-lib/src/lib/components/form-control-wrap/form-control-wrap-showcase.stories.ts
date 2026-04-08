import type { Meta, StoryObj } from '@storybook/angular';
import { moduleMetadata } from '@storybook/angular';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { ControlWrapComponent } from './control-wrap/control-wrap.component';
import { ControlViewComponent } from './control-view/control-view.component';
import { ControlComponent } from './control/control.component';

const meta: Meta = {
	title: 'Components/Формы/ControlWrap Showcase',
	decorators: [
		moduleMetadata({
			imports: [
				CommonModule,
				FormsModule,
				InputTextModule,
				TextareaModule,
				ButtonModule,
				SelectModule,
				ControlWrapComponent,
				ControlViewComponent,
				ControlComponent,
			],
		}),
	],
};

export default meta;
type Story = StoryObj;

export const ReadEditModes: Story = {
	render: () => {
		const typeOptions = [
			{ label: 'Розница', value: 'retail' },
			{ label: 'Опт', value: 'wholesale' },
			{ label: 'СТО', value: 'service' },
		];

		return {
			props: {
			nameEdit: false,
			descriptionEdit: false,
			typeEdit: false,
			activeEdit: false,
			formData: {
				name: 'ООО Тестовый клиент',
				description: 'Описание клиента для демонстрации режима чтения/редактирования',
				type: 'retail',
				active: true,
			},
				typeOptions,
				getTypeLabel: (value: string): string => {
					const option = typeOptions.find((item) => item.value === value);
					return option?.label ?? 'Не выбрано';
				},
			},
			template: `
			<div class="form-shell form-stack" style="max-width: 640px;">
				<lib-control-wrap
					label="Название"
					[editMode]="nameEdit"
					(editModeChange)="nameEdit = $event"
				>
					<lib-control-view>
						<div #clickToEdit>
							{{ formData.name || 'Не указано' }}
						</div>
					</lib-control-view>
					<lib-control>
						<div class="form-row-inline">
							<input
								pInputText
								class="w-full"
								[(ngModel)]="formData.name"
								placeholder="Введите название"
							/>
							<button
								*ngIf="nameEdit"
								pButton
								icon="pi pi-times"
								type="button"
								class="p-button-text p-button-sm"
								(click)="nameEdit = false"
							></button>
						</div>
					</lib-control>
				</lib-control-wrap>

				<lib-control-wrap
					label="Описание"
					[editMode]="descriptionEdit"
					(editModeChange)="descriptionEdit = $event"
				>
					<lib-control-view>
						<div #clickToEdit>
							{{ formData.description || 'Не указано' }}
						</div>
					</lib-control-view>
					<lib-control>
						<div class="form-row-inline">
							<textarea
								pTextarea
								class="w-full"
								rows="3"
								[(ngModel)]="formData.description"
								placeholder="Введите описание"
							></textarea>
							<button
								*ngIf="descriptionEdit"
								pButton
								icon="pi pi-times"
								type="button"
								class="p-button-text p-button-sm"
								(click)="descriptionEdit = false"
							></button>
						</div>
					</lib-control>
				</lib-control-wrap>

				<lib-control-wrap
					label="Тип клиента"
					[editMode]="typeEdit"
					(editModeChange)="typeEdit = $event"
					[errors]="!formData.type ? { required: true } : null"
				>
					<lib-control-view>
						<div #clickToEdit>
							{{ getTypeLabel(formData.type) }}
						</div>
					</lib-control-view>
					<lib-control>
						<div class="form-row-inline">
							<p-select
								class="w-full"
								[options]="typeOptions"
								optionLabel="label"
								optionValue="value"
								[(ngModel)]="formData.type"
								placeholder="Выберите тип"
							></p-select>
							<button
								*ngIf="typeEdit"
								pButton
								icon="pi pi-times"
								type="button"
								class="p-button-text p-button-sm"
								(click)="typeEdit = false"
							></button>
						</div>
					</lib-control>
				</lib-control-wrap>

				<lib-control-wrap
					label="Активен"
					[editMode]="activeEdit"
					(editModeChange)="activeEdit = $event"
				>
					<lib-control-view>
						<div #clickToEdit>{{ formData.active ? 'Да' : 'Нет' }}</div>
					</lib-control-view>
					<lib-control>
						<div class="form-row-inline">
							<label style="display:flex;align-items:center;gap:8px;">
								<input type="checkbox" [(ngModel)]="formData.active" />
								<span>Активный клиент</span>
							</label>
							<button
								*ngIf="activeEdit"
								pButton
								icon="pi pi-times"
								type="button"
								class="p-button-text p-button-sm"
								(click)="activeEdit = false"
							></button>
						</div>
					</lib-control>
				</lib-control-wrap>
			</div>
			`,
		};
	},
};
