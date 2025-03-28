import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Avatar {
  name: string;
  src: string;
  alt: string;
}

@Component({
	selector: 'lib-avatars',
	imports: [CommonModule],
	templateUrl: './avatars.component.html',
	styleUrl: './avatars.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarsComponent {
  @Input() avatars: Avatar[] = [];
  @Input() maxInRow: number = 4;

  showAllAvatars = false;

  toggleAvatars() {
    this.showAllAvatars = !this.showAllAvatars;
  }
}
