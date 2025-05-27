import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';


@Component({
	selector: 'lib-avatar',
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

	public width = 28;
	public height = 28;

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

	protected onImageErrors() {
		this.noImage = true;
	}
}
