import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { MenuComponent } from '@app/shared/components/menu/menu.component';

@Component({
	selector: 'ets-full-layouts',
	imports: [RouterOutlet, MenuComponent],
	templateUrl: './full-layouts.component.html',
	styleUrl: './full-layouts.component.scss',
})
export class FullLayoutsComponent {}
