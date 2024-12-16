import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { StartComponent } from './components/start/start.component';
import { UserExtComponent } from './components/user-ext/user-ext.component';

@Component({
  standalone: true,
  imports: [RouterModule, StartComponent, UserExtComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'front';
}
