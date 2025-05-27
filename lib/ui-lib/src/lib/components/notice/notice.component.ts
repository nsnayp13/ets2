import { booleanAttribute, Component, EventEmitter, Input, Output } from '@angular/core';
import { TextComponent } from '../typography/text/text.component';
import { IconComponent } from '../icon/icon.component';
import { NgIf } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';

@Component({
	selector: 'lib-notice',
	templateUrl: './notice.component.html',
	styleUrls: ['./notice.component.scss'],
	standalone: true,
	imports: [TextComponent, IconComponent, NgIf, LucideAngularModule],
})
export class NoticeComponent {
	@Input()
	public type: 'ok' | 'error' | 'warning' | 'base' = 'ok';

	@Input({ transform: booleanAttribute })
	public isLabeled = true;

	@Input()
	public title: string | undefined;

	@Input()
	public size: '1' | '2' | '3' | '4' = '2';

	@Input()
	public text: string | undefined;

	@Output() public close = new EventEmitter<any>();

	closeNotice() {
		this.close.emit();
	}
}
