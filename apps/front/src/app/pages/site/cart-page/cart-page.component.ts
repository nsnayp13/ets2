import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from 'lib/ui-lib/src/lib/components/sidebar/sidebar.component';
import { CartComponent } from '../../../components/cart/cart.component';

@Component({
	selector: 'ets-cart-page',
	imports: [CommonModule, SidebarComponent, CartComponent],
	templateUrl: './cart-page.component.html',
	styleUrl: './cart-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartPageComponent {}
