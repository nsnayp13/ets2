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
			class="box-border flex h-full min-h-0 w-full min-w-0 max-w-full flex-1 flex-col overflow-hidden p-0"
		>
			<ets-sto-posts-gantt-demo class="h-full min-h-0 w-full flex-1" />
		</div>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PostsGanttDemoPageComponent {}
