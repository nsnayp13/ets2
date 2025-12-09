import { computed, Injectable, signal } from '@angular/core';
import { TreeNode } from 'primeng/api';

// Сервис для управления состоянием через сигналы
@Injectable({ providedIn: 'root' })
export class FormStateService {
	// Сигнал с текущим ID
	private selectedId = signal<number | null>(null);

	// Вычисляемый сигнал для формы
	formProps = computed(() => {
		const id = this.selectedId();
		return { id: id ?? undefined };
	});

	// Публичный геттер для компонентов
	getFormProps() {
		return this.formProps;
	}

	// Метод для обновления ID
	updateSelectedId(id: number) {
		this.selectedId.set(id);
	}
}

// Родительский компонент
export class ClientPanelComponent {
	constructor(private formState: FormStateService) {}

	onTreeNodeClick(event: { type: string; node: TreeNode }) {
		const id = event.node.data.id;

		// Обновляем через сервис
		this.formState.updateSelectedId(id);

		// Локальные действия
		// this.openFormAccount();
	}
	openFormAccount() {
		throw new Error('Method not implemented.');
	}
}
