export function resetInlineEditState<T = unknown>(
	setFieldEditModes: (value: Record<string, boolean>) => void,
	setOriginalValues: (value: Record<string, T>) => void,
): void {
	setFieldEditModes({});
	setOriginalValues({});
}
