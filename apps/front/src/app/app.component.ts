import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { NotificationToastComponent } from '@ui/components/notification-toast/notification-toast.component';
import { SearchPopupComponent } from '@ui/components/search-popup/search-popup.component';


@Component({
	standalone: true,
	imports: [RouterModule, NotificationToastComponent, SearchPopupComponent],
	selector: 'app-root',
	templateUrl: './app.component.html',
	styleUrl: './app.component.scss'
})
export class AppComponent {
	title = 'front';
}
