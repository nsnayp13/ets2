import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { StartComponent } from './components/start/start.component';

@Component({
  standalone: true,
  imports: [RouterModule, StartComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
})
export class AppComponent {
  title = 'front';
}
