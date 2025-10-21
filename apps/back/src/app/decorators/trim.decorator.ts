import { Transform, TransformFnParams } from 'class-transformer';

export const Trim = (): PropertyDecorator =>
	Transform(({ value }: TransformFnParams) => {
		if (typeof value === 'string') {
			return value.trim();
		}
		if (Array.isArray(value)) {
			return value.map(v => (typeof v === 'string' ? v.trim() : v));
		}
		return value;
	});
