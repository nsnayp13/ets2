import { Directive, ElementRef, Input, HostListener, Renderer2, OnChanges } from '@angular/core';

@Directive({
  selector: '[truncateText]'
})
export class TruncateTextDirective implements OnChanges {
  @Input() truncateText!: number; // Количество символов
  @Input() fullText!: string; // Полный текст

  private tooltip!: HTMLElement | null;

  constructor(private el: ElementRef, private renderer: Renderer2) {
    this.renderer.addClass(this.el.nativeElement, 'relative');
  }

  ngOnChanges() {
    if (this.fullText && this.truncateText && this.fullText.length > this.truncateText) {
      const truncatedText = this.fullText.slice(0, this.truncateText) + '...';
      this.renderer.setProperty(this.el.nativeElement, 'textContent', truncatedText);
      this.renderer.setStyle(this.el.nativeElement, 'cursor', 'pointer');
    } else {
      this.renderer.setProperty(this.el.nativeElement, 'textContent', this.fullText);
    }
  }

  @HostListener('mouseenter') onMouseEnter() {
    if (!this.tooltip && this.fullText.length > this.truncateText) {
      this.tooltip = this.renderer.createElement('div');
      this.renderer.appendChild(this.tooltip, this.renderer.createText(this.fullText));

      this.renderer.addClass(this.tooltip, 'absolute');
      this.renderer.addClass(this.tooltip, 'bg-blue-100');
      this.renderer.addClass(this.tooltip, 'text-white');
      this.renderer.addClass(this.tooltip, 'text-xs');
      this.renderer.addClass(this.tooltip, 'px-3');
      this.renderer.addClass(this.tooltip, 'py-1');
      this.renderer.addClass(this.tooltip, 'rounded-md');
      this.renderer.addClass(this.tooltip, 'whitespace-nowrap');
      this.renderer.addClass(this.tooltip, 'z-50');
      this.renderer.addClass(this.tooltip, 'top-full');
      this.renderer.addClass(this.tooltip, 'left-1/2');
      this.renderer.addClass(this.tooltip, 'transform');
      this.renderer.addClass(this.tooltip, '-translate-x-1/2');
      this.renderer.addClass(this.tooltip, 'mt-1');
      this.renderer.addClass(this.tooltip, 'shadow-lg');

      this.renderer.appendChild(this.el.nativeElement, this.tooltip);
    }
  }

  @HostListener('mouseleave') onMouseLeave() {
    if (this.tooltip) {
      this.renderer.removeChild(this.el.nativeElement, this.tooltip);
      this.tooltip = null;
    }
  }
}
