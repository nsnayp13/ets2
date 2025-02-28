import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'numberFormat'
})
export class NumberFormatPipe implements PipeTransform {

  transform(number: any, separator = ' ', decimals = 0, dec_point = ' '): any {
    number = (number + '').replace(/[^0-9+\-Ee.]/g, '');
    const n: number = !isFinite(+number) ? 0 : +number;
    const prec: number = !isFinite(+decimals) ? 0 : Math.abs(decimals);
    const sep: string = separator ?? ',';
    const dec: string = dec_point ?? '.';

    const toFixedFix = (num: number, precision: number): string => {
      const k = Math.pow(10, precision);
      return (Math.round(num * k) / k).toFixed(precision);
    };

    // Фиксим баг в IE parseFloat(0.55).toFixed(0) = 0;
    let s: string[] = (prec ? toFixedFix(n, prec) : Math.round(n).toString()).split('.');

    if (s[0].length > 3) {
      s[0] = s[0].replace(/\B(?=(?:\d{3})+(?!\d))/g, sep);
    }

    if (prec > 0) {
      s[1] = (s[1] || '').padEnd(prec, '0');
    }

    return s.join(dec);
  }
}
