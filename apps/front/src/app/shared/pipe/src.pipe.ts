import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

@Pipe({
  name: 'src'
})
export class SrcPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {}

  transform(value: any): SafeResourceUrl | null {
    if (!value) return null;

    let rawSrc: string | null = null;

    // Если передан объект с src
    if (typeof value === 'object' && 'src' in value) {
      rawSrc = value.src;
    }

    // Если это строка, и в ней есть тег со src
    if (typeof value === 'string') {
      const match = value.match(/src=["']([^"']+)["']/);
      if (match) {
        rawSrc = match[1];
      }
    }

    return rawSrc ? this.sanitizer.bypassSecurityTrustResourceUrl(rawSrc) : null;
  }
}
