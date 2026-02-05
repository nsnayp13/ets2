import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TasksListComponent } from '../../../components/admin/tasks/task-list/tasks-list.component';

@Component({
	selector: 'ets-admin-tasks-page',
	standalone: true,
	imports: [CommonModule, TasksListComponent],
	templateUrl: './tasks-page.component.html',
	styleUrl: './tasks-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TasksPageComponent {}
