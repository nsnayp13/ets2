import { ChangeDetectionStrategy, Component, HostListener } from '@angular/core';
import { SearchPopupService } from '@ui/components/search-popup/search-popup.service';
import { FormsModule } from '@angular/forms';
import { NgForOf, NgIf } from '@angular/common';

@Component({
	selector: 'lib-search-popup',
	imports: [FormsModule, NgIf, NgForOf],
	templateUrl: './search-popup.component.html',
	styleUrl: './search-popup.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	standalone: true,
})
export class SearchPopupComponent {
  isOpen = false;
  query = '';
  results: { id: number; title: string; url: string }[] = [];

  constructor(private searchService: SearchPopupService) {}

  @HostListener('window:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    console.log('onKeydown', event.ctrlKey && event.shiftKey && event.key);
    if (event.ctrlKey && event.key === 'k') {
      event.preventDefault();
      this.isOpen = !this.isOpen;
    }
    if (event.key === 'Escape') {
      this.isOpen = false;
    }
  }

  search() {
    this.results = this.searchService.search(this.query);
  }

  closePopup() {
    this.isOpen = false;
  }
}
