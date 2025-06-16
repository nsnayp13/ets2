import { Component } from '@angular/core';
import {
	IToast,
	NotificationToastService,
} from '../../../../../service/src/lib/services/notification-toast.service';
import { Observable } from 'rxjs';
import { AsyncPipe, NgForOf, NgIf } from '@angular/common';
import { NoticeComponent } from '../notice/notice.component';

@Component({
	selector: 'lib-notification-toast',
	templateUrl: './notification-toast.component.html',
	styleUrls: ['./notification-toast.component.scss'],
	standalone: true,
	imports: [AsyncPipe, NoticeComponent, NgIf, NgForOf],
})
export class NotificationToastComponent {
	public toasts$: Observable<IToast[]>;

	constructor(private readonly notificationToastService: NotificationToastService) {
		this.toasts$ = this.notificationToastService.notificationsStorage$;
	}

	deleteToast(id: number) {
		this.notificationToastService.deleteToast(id);
	}
}
