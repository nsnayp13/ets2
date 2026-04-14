import { ChangeDetectionStrategy, Component } from '@angular/core';
import { StoPostsGanttDemoComponent } from './sto-posts-gantt-demo.component';

/**
 * Демо-страница: план загрузки постов (разбор / ремонт) и доска стадий воронки; слои согласованы по смыслу,
 * а не как один автоматический вывод друг из друга.
 */
@Component({
	selector: 'ets-posts-gantt-demo-page',
	standalone: true,
	imports: [StoPostsGanttDemoComponent],
	template: `
		<div
			class="box-border flex min-h-0 max-w-full flex-1 flex-col overflow-hidden px-4 pt-2 pb-0 min-w-0"
		>
			<ets-sto-posts-gantt-demo class="min-h-0 flex-1" />
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostsGanttDemoPageComponent {}
