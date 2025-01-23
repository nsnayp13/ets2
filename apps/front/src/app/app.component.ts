import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { StartComponent } from './components/start/start.component';
import { NotificationToastComponent } from '@app/shared/components/notification-toast/notification-toast.component';

@Component({
	standalone: true,
	imports: [RouterModule, StartComponent, NotificationToastComponent],
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss',
})
export class AppComponent {
	title = 'front';
}
