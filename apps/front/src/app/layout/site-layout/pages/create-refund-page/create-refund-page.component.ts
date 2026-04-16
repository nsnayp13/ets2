import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CreateRefundFormComponent } from '../../components/create-refund-form/create-refund-form.component';

/**
 * Страница «Создание возврата» — контейнер с заголовком и формой создания возврата.
 */
@Component({
	selector: 'ets-create-refund-page',
	standalone: true,
	imports: [CommonModule, RouterLink, CreateRefundFormComponent],
	template: `
		<div class="max-w-7xl mx-auto py-4">
			@if (!isPlainFormMode()) {
				<div class="mb-4 flex flex-wrap items-center gap-2">
					<a
						routerLink="/layout/profile/refunds"
						queryParamsHandling="merge"
						class="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
					>
						← Назад к списку возвратов
					</a>
				</div>
				<h1 class="text-2xl font-semibold mb-6">Оформление заявки на возврат</h1>
			}
			<ets-create-refund-form />
		</div>
	`,
})
export class CreateRefundPageComponent {
	private readonly route = inject(ActivatedRoute);

	readonly isPlainFormMode = computed(
		() => this.route.snapshot.queryParamMap.get('headless') === 'true',
	);
}
