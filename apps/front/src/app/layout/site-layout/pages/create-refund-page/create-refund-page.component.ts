import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { CreateRefundFormComponent } from '../../components/create-refund-form/create-refund-form.component';

/**
 * Страница «Создание возврата» — контейнер с заголовком и формой создания возврата.
 */
@Component({
	selector: 'ets-create-refund-page',
	standalone: true,
	imports: [CommonModule, RouterLink, CreateRefundFormComponent],
	template: `
		<div class="max-w-7xl mx-auto">
			<div class="mb-4 flex flex-wrap items-center gap-2">
				<a
					routerLink="/layout/profile/refunds"
					class="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
				>
					← Назад к списку возвратов
				</a>
			</div>
			<h1 class="text-2xl font-semibold mb-6">Оформление заявки на возврат</h1>
			<ets-create-refund-form />
		</div>
	`,
})
export class CreateRefundPageComponent {}
