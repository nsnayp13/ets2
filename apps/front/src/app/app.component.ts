import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { UserExtComponent } from './components/user-ext/user-ext.component';
import { DefaultDataServiceConfig } from '@ngrx/data';
import { defaultDataServiceConfig } from './components/user-ext/user-ext.entity-metadata';

@Component({
  standalone: true,
  imports: [RouterModule, UserExtComponent],
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [
    { provide: DefaultDataServiceConfig, useValue: defaultDataServiceConfig }
  ],
})
export class AppComponent {
  title = 'front';
}
