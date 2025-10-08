import { Injectable, inject } from '@angular/core';
import { TreeService } from '../services/tree.service';

@Injectable({ providedIn: 'root' })
export class CatalogFacade {
	private readonly tree = inject(TreeService);

	/**
	 * Сигнал с текущими уровнями каталога (результат последней загрузки).
	 */
	levels = this.tree.levels;
	/**
	 * Сигнал флага загрузки дерева каталога.
	 */
	loading = this.tree.loading;
	/**
	 * Сигнал текста ошибки последней операции загрузки (если была).
	 */
	error = this.tree.error;

	/**
	 * Устанавливает параметры для запроса дерева каталога.
	 * Не запускает загрузку, только обновляет параметры в сервисе.
	 */
	setTreeParams(params: { limit?: number | null; productId?: string | null }) {
		this.tree.setParams(params);
	}

	/**
	 * Загружает дерево каталога.
	 * Параметры можно передать здесь (они будут применены сразу) либо предварительно через setTreeParams.
	 */
	loadTree(params?: { limit?: number | null; productId?: string | null }) {
		this.tree.load(params);
	}
}
