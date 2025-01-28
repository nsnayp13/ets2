import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
	selector: 'ets-button',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './button.component.html',
	styleUrl: './button.component.scss',
})
export class ButtonComponent {
  @Input() public type:
    | 'primary'
    | 'secondary'
    | 'muted'
    | 'tertiary'
    | 'quaternary'
    | 'usually'
    | 'outline' = 'primary';

  @Input() public size: 'large' | 'medium' | 'small' = 'medium';
  @Input() public disabled = false;
}
