import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
	name: 'numberFormat',
	standalone: true,
	pure: true,
})
export class NumberFormatPipe implements PipeTransform {
	transform(value: unknown, decimals = 0, dec_point = ' ', separator = ' '): string {
		const number = (value + '').replace(/[^0-9+\-Ee.]/g, '');
		const n = !isFinite(+number) ? 0 : +number;
		const prec = !isFinite(+decimals) ? 0 : Math.abs(Number(decimals));
		const sep = typeof separator === 'undefined' ? ',' : separator;
		const dec = typeof dec_point === 'undefined' ? '.' : dec_point;
		const toFixedFix = (num: number, p: number) => {
			const k = Math.pow(10, p);
			return '' + (Math.round(num * k) / k).toFixed(p);
		};
		const s = (prec ? toFixedFix(n, prec) : '' + Math.round(n)).split('.');
		if (s[0].length > 3) {
			s[0] = s[0].replace(/\B(?=(?:\d{3})+(?!\d))/g, sep);
		}
		if ((s[1] || '').length < prec) {
			s[1] = s[1] || '';
			s[1] += new Array(prec - s[1].length + 1).join('0');
		}
		return s.join(dec);
	}
}
