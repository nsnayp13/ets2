import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-tasktable-page',
	imports: [CommonModule],
	templateUrl: './tasktable-page.component.html',
	styleUrl: './tasktable-page.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TasktablePageComponent {}
