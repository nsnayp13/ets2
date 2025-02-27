import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';


@Component({
	selector: 'ets-avatar',
	imports: [CommonModule, LucideAngularModule],
	templateUrl: './avatar.component.html',
	styleUrl: './avatar.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class AvatarComponent {
	@Input() src: string | null = null;
	@Input() public size: 'xs' | 's' | 'm' | 'l' = 'xs';
	@Input() public isSquare = true;

	private width = 28;
	private height = 28;

	protected noImage = false;

	defaultImage = 'assets/default-avatar.png';

	get imageSrc(): string {
		return this.src || this.defaultImage;
	}

	get avatarStyle(): object {
		return {
			width: `${this.size}px`,
			height: `${this.size}px`,
		};
	}

	// get avatarStyle(): any {
	//   switch (this.size) {
	//     case 'l':
	//       this.width = this.isSquare ? 76 : 72;
	//       this.height = this.isSquare ? 76 : 96;
	//
	//       return;
	//     case 'm':
	//       this.width = this.isSquare ? 56 : 58;
	//       this.height = this.isSquare ? 56 : 77;
	//
	//       return;
	//     case 's':
	//       this.width = this.isSquare ? 38 : 44;
	//       this.height = this.isSquare ? 38 : 59;
	//
	//       return;
	//     case 'xs':
	//       this.width = this.isSquare ? 28 : 28;
	//       this.height = this.isSquare ? 28 : 36;
	//   }
	// }

	protected onImageError() {
		this.noImage = true;
	}
}
