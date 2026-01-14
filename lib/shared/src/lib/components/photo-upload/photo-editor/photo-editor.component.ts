import {
	Component,
	Input,
	Output,
	EventEmitter,
	ChangeDetectionStrategy,
	ViewChild,
	ElementRef,
	AfterViewInit,
	OnDestroy,
	signal,
	computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FileEntity, CropArea } from '../interfaces';

@Component({
	selector: 'ets-photo-editor',
	standalone: true,
	imports: [CommonModule],
	templateUrl: './photo-editor.component.html',
	styleUrl: './photo-editor.component.css',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhotoEditorComponent implements AfterViewInit, OnDestroy {
	@Input() file!: FileEntity;
	@Output() save = new EventEmitter<FileEntity>();
	@Output() cancel = new EventEmitter<void>();

	@ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
	@ViewChild('image', { static: false }) imageRef!: ElementRef<HTMLImageElement>;
	@ViewChild('container', { static: false }) containerRef!: ElementRef<HTMLDivElement>;

	private canvas!: HTMLCanvasElement;
	private ctx!: CanvasRenderingContext2D;
	private image!: HTMLImageElement;
	private isDragging = false;
	private dragStart = { x: 0, y: 0 };
	private dragStartCrop: CropArea | null = null; // Начальное состояние области обрезки при начале перетаскивания
	private dragType: 'move' | 'resize-nw' | 'resize-ne' | 'resize-sw' | 'resize-se' | null = null;
	private cropArea = signal<CropArea>({ x: 0, y: 0, width: 0, height: 0 });
	private cropMode = signal<'square' | 'free'>('square'); // Режим обрезки
	private imageDisplaySize = signal({ width: 0, height: 0, x: 0, y: 0 }); // Размеры изображения на canvas
	private resizeHandler = () => this.updateEditorSize();

	// Размеры для отображения (будут вычисляться динамически)
	private editorWidth = signal(800);
	private editorHeight = signal(600);
	readonly cropHandleSize = 12;

	// Вычисляемые значения
	readonly cropAreaDisplay = computed(() => this.cropArea());
	readonly cropModeDisplay = computed(() => this.cropMode());

	ngAfterViewInit(): void {
		this.canvas = this.canvasRef.nativeElement;
		this.ctx = this.canvas.getContext('2d')!;
		this.image = this.imageRef.nativeElement;

		// Вычисляем размеры контейнера
		this.updateEditorSize();

		// Слушаем изменения размера окна
		window.addEventListener('resize', this.resizeHandler);

		this.image.onload = () => {
			this.initializeEditor();
		};

		// Загружаем изображение
		if (this.file.previewUrl) {
			this.image.src = this.file.previewUrl;
		}
	}

	private updateEditorSize(): void {
		if (this.containerRef?.nativeElement && this.canvasRef?.nativeElement) {
			const container = this.containerRef.nativeElement;
			const rect = container.getBoundingClientRect();
			const newWidth = Math.floor(rect.width);
			const newHeight = Math.floor(rect.height);

			if (newWidth > 0 && newHeight > 0) {
				this.editorWidth.set(newWidth);
				this.editorHeight.set(newHeight);

				// Обновляем размер canvas
				this.canvas = this.canvasRef.nativeElement;
				this.canvas.width = newWidth;
				this.canvas.height = newHeight;
				this.ctx = this.canvas.getContext('2d')!;

				// Пересчитываем размеры изображения и области обрезки
				if (this.image && this.image.complete) {
					// Сохраняем пропорции области обрезки относительно изображения
					const oldCrop = this.cropArea();
					const oldImgSize = this.imageDisplaySize();

					// Пересчитываем размеры изображения
					this.calculateImageDisplaySize();
					const newImgSize = this.imageDisplaySize();

					// Масштабируем область обрезки пропорционально
					if (oldImgSize.width > 0 && oldImgSize.height > 0) {
						const scaleX = newImgSize.width / oldImgSize.width;
						const scaleY = newImgSize.height / oldImgSize.height;

						const newCropX = newImgSize.x + (oldCrop.x - oldImgSize.x) * scaleX;
						const newCropY = newImgSize.y + (oldCrop.y - oldImgSize.y) * scaleY;
						const newCropWidth = oldCrop.width * scaleX;
						const newCropHeight = oldCrop.height * scaleY;

						// Ограничиваем область обрезки границами изображения
						const maxX = newImgSize.x + newImgSize.width - newCropWidth;
						const maxY = newImgSize.y + newImgSize.height - newCropHeight;

						this.cropArea.set({
							x: Math.max(newImgSize.x, Math.min(maxX, newCropX)),
							y: Math.max(newImgSize.y, Math.min(maxY, newCropY)),
							width: Math.min(newCropWidth, newImgSize.width),
							height: Math.min(newCropHeight, newImgSize.height),
						});
					}

					this.draw();
				}
			}
		}
	}

	ngOnDestroy(): void {
		// Очистка ресурсов
		window.removeEventListener('resize', this.resizeHandler);
	}

	private initializeEditor(): void {
		this.calculateImageDisplaySize();

		// Инициализируем область обрезки как квадрат по центру
		const imgSize = this.imageDisplaySize();
		const cropSize = Math.min(imgSize.width, imgSize.height) * 0.8;
		const cropX = imgSize.x + (imgSize.width - cropSize) / 2;
		const cropY = imgSize.y + (imgSize.height - cropSize) / 2;

		this.cropArea.set({
			x: cropX,
			y: cropY,
			width: cropSize,
			height: cropSize,
		});

		this.draw();
	}

	setCropMode(mode: 'square' | 'free'): void {
		this.cropMode.set(mode);
		if (mode === 'square') {
			// При переключении на square делаем область квадратной
			const crop = this.cropArea();
			const size = Math.min(crop.width, crop.height);
			this.cropArea.set({
				...crop,
				width: size,
				height: size,
			});
		}
		this.draw();
	}

	private calculateImageDisplaySize(): void {
		if (!this.image) return;

		const img = this.image;
		const canvasWidth = this.editorWidth();
		const canvasHeight = this.editorHeight();
		const imgAspect = img.width / img.height;
		const canvasAspect = canvasWidth / canvasHeight;

		let displayWidth: number;
		let displayHeight: number;
		let x: number;
		let y: number;

		// Вычисляем размеры изображения с сохранением пропорций (fit в canvas)
		if (imgAspect > canvasAspect) {
			// Изображение шире - подгоняем по ширине
			displayWidth = canvasWidth;
			displayHeight = canvasWidth / imgAspect;
			x = 0;
			y = (canvasHeight - displayHeight) / 2;
		} else {
			// Изображение выше - подгоняем по высоте
			displayHeight = canvasHeight;
			displayWidth = canvasHeight * imgAspect;
			x = (canvasWidth - displayWidth) / 2;
			y = 0;
		}

		this.imageDisplaySize.set({ width: displayWidth, height: displayHeight, x, y });
	}

	private draw(): void {
		if (!this.ctx || !this.image) return;

		const width = this.editorWidth();
		const height = this.editorHeight();

		// Очищаем canvas
		this.ctx.clearRect(0, 0, width, height);

		// Вычисляем размеры изображения для fit в canvas
		this.calculateImageDisplaySize();
		const imgSize = this.imageDisplaySize();

		// Рисуем изображение с сохранением пропорций (fit в canvas)
		this.ctx.drawImage(this.image, imgSize.x, imgSize.y, imgSize.width, imgSize.height);

		// Рисуем затемнение вне области обрезки
		this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
		this.ctx.fillRect(0, 0, width, height);

		// Очищаем область обрезки (делаем её прозрачной)
		const crop = this.cropArea();
		this.ctx.save();
		this.ctx.globalCompositeOperation = 'destination-out';
		this.ctx.fillRect(crop.x, crop.y, crop.width, crop.height);
		this.ctx.restore();

		// Рисуем рамку обрезки
		this.ctx.strokeStyle = '#3b82f6';
		this.ctx.lineWidth = 2;
		this.ctx.setLineDash([]);
		this.ctx.strokeRect(crop.x, crop.y, crop.width, crop.height);

		// Рисуем угловые маркеры
		this.drawCropHandles(crop);
	}

	private drawCropHandles(crop: CropArea): void {
		const size = this.cropHandleSize;
		const halfSize = size / 2;
		const mode = this.cropMode();

		this.ctx.fillStyle = '#3b82f6';
		this.ctx.strokeStyle = '#ffffff';
		this.ctx.lineWidth = 2;

		// В режиме free рисуем все углы, в режиме square тоже (для визуального единообразия)
		const corners = [
			{ x: crop.x, y: crop.y }, // Верхний левый
			{ x: crop.x + crop.width, y: crop.y }, // Верхний правый
			{ x: crop.x, y: crop.y + crop.height }, // Нижний левый
			{ x: crop.x + crop.width, y: crop.y + crop.height }, // Нижний правый
		];

		corners.forEach(corner => {
			this.ctx.beginPath();
			this.ctx.arc(corner.x, corner.y, halfSize, 0, Math.PI * 2);
			this.ctx.fill();
			this.ctx.stroke();
		});
	}

	onMouseDown(event: MouseEvent): void {
		const rect = this.canvas.getBoundingClientRect();
		const x = event.clientX - rect.left;
		const y = event.clientY - rect.top;

		const crop = this.cropArea();
		const handleSize = this.cropHandleSize * 2;
		const mode = this.cropMode();

		// В режиме free проверяем, кликнули ли на угловой маркер для изменения размера
		if (mode === 'free') {
			const corners = [
				{ x: crop.x, y: crop.y, type: 'resize-nw' as const },
				{ x: crop.x + crop.width, y: crop.y, type: 'resize-ne' as const },
				{ x: crop.x, y: crop.y + crop.height, type: 'resize-sw' as const },
				{ x: crop.x + crop.width, y: crop.y + crop.height, type: 'resize-se' as const },
			];

			for (const corner of corners) {
				const dist = Math.sqrt(Math.pow(x - corner.x, 2) + Math.pow(y - corner.y, 2));
				if (dist < handleSize) {
					this.isDragging = true;
					this.dragType = corner.type;
					this.dragStart = { x, y };
					this.dragStartCrop = { ...crop }; // Сохраняем начальное состояние
					return;
				}
			}
		}

		// Проверяем, кликнули ли внутри области обрезки для перемещения
		if (x >= crop.x && x <= crop.x + crop.width && y >= crop.y && y <= crop.y + crop.height) {
			this.isDragging = true;
			this.dragType = 'move';
			this.dragStart = { x: x - crop.x, y: y - crop.y };
			this.dragStartCrop = null; // Для перемещения не нужно
		}
	}

	onMouseMove(event: MouseEvent): void {
		if (!this.isDragging || !this.dragType) return;

		const rect = this.canvas.getBoundingClientRect();
		const x = event.clientX - rect.left;
		const y = event.clientY - rect.top;

		const crop = this.cropArea();
		const imgSize = this.imageDisplaySize();
		const mode = this.cropMode();

		if (this.dragType === 'move') {
			// Перемещение области обрезки
			const minX = imgSize.x;
			const minY = imgSize.y;
			const maxX = imgSize.x + imgSize.width - crop.width;
			const maxY = imgSize.y + imgSize.height - crop.height;

			const newX = Math.max(minX, Math.min(maxX, x - this.dragStart.x));
			const newY = Math.max(minY, Math.min(maxY, y - this.dragStart.y));

			this.cropArea.set({
				...crop,
				x: newX,
				y: newY,
			});
		} else if (mode === 'free' && this.dragType.startsWith('resize-') && this.dragStartCrop) {
			// Изменение размера через углы (только в режиме free)
			const startCrop = this.dragStartCrop;
			const deltaX = x - this.dragStart.x;
			const deltaY = y - this.dragStart.y;

			let newCrop = { ...startCrop };

			if (this.dragType === 'resize-nw') {
				// Верхний левый угол - двигаем верхний левый угол
				const newX = Math.max(imgSize.x, startCrop.x + deltaX);
				const newY = Math.max(imgSize.y, startCrop.y + deltaY);
				newCrop.width = startCrop.width - (newX - startCrop.x);
				newCrop.height = startCrop.height - (newY - startCrop.y);
				newCrop.x = newX;
				newCrop.y = newY;
			} else if (this.dragType === 'resize-ne') {
				// Верхний правый угол - двигаем верхний правый угол
				const newY = Math.max(imgSize.y, startCrop.y + deltaY);
				newCrop.width = startCrop.width + deltaX;
				newCrop.height = startCrop.height - (newY - startCrop.y);
				newCrop.y = newY;
			} else if (this.dragType === 'resize-sw') {
				// Нижний левый угол - двигаем нижний левый угол
				const newX = Math.max(imgSize.x, startCrop.x + deltaX);
				newCrop.width = startCrop.width - (newX - startCrop.x);
				newCrop.height = startCrop.height + deltaY;
				newCrop.x = newX;
			} else if (this.dragType === 'resize-se') {
				// Нижний правый угол - двигаем нижний правый угол
				newCrop.width = startCrop.width + deltaX;
				newCrop.height = startCrop.height + deltaY;
			}

			// Ограничиваем границами изображения
			const minSize = 50;
			newCrop.width = Math.max(minSize, Math.min(imgSize.width, newCrop.width));
			newCrop.height = Math.max(minSize, Math.min(imgSize.height, newCrop.height));

			// Проверяем границы
			if (newCrop.x < imgSize.x) {
				newCrop.width += newCrop.x - imgSize.x;
				newCrop.x = imgSize.x;
			}
			if (newCrop.y < imgSize.y) {
				newCrop.height += newCrop.y - imgSize.y;
				newCrop.y = imgSize.y;
			}
			if (newCrop.x + newCrop.width > imgSize.x + imgSize.width) {
				newCrop.width = imgSize.x + imgSize.width - newCrop.x;
			}
			if (newCrop.y + newCrop.height > imgSize.y + imgSize.height) {
				newCrop.height = imgSize.y + imgSize.height - newCrop.y;
			}

			this.cropArea.set(newCrop);
		}

		this.draw();
	}

	onMouseUp(): void {
		this.isDragging = false;
		this.dragType = null;
		this.dragStartCrop = null;
	}

	onMouseHover(event: MouseEvent): void {
		if (this.isDragging || this.cropMode() !== 'free') return;

		const rect = this.canvas.getBoundingClientRect();
		const x = event.clientX - rect.left;
		const y = event.clientY - rect.top;

		const crop = this.cropArea();
		const handleSize = this.cropHandleSize * 2;

		// Проверяем, наведена ли мышь на углы
		const corners = [
			{ x: crop.x, y: crop.y, cursor: 'nwse-resize' },
			{ x: crop.x + crop.width, y: crop.y, cursor: 'nesw-resize' },
			{ x: crop.x, y: crop.y + crop.height, cursor: 'nesw-resize' },
			{ x: crop.x + crop.width, y: crop.y + crop.height, cursor: 'nwse-resize' },
		];

		for (const corner of corners) {
			const dist = Math.sqrt(Math.pow(x - corner.x, 2) + Math.pow(y - corner.y, 2));
			if (dist < handleSize) {
				this.canvas.style.cursor = corner.cursor;
				return;
			}
		}

		// Проверяем, внутри ли области обрезки
		if (x >= crop.x && x <= crop.x + crop.width && y >= crop.y && y <= crop.y + crop.height) {
			this.canvas.style.cursor = 'move';
		} else {
			this.canvas.style.cursor = 'default';
		}
	}

	onMouseLeave(): void {
		if (!this.isDragging) {
			this.canvas.style.cursor = 'default';
		}
	}

	onWheel(event: WheelEvent): void {
		event.preventDefault();
		// Изменение размера области обрезки при прокрутке
		const delta = event.deltaY > 0 ? -10 : 10;
		this.resizeCrop(delta > 0 ? 'increase' : 'decrease');
	}

	// Изменение размера области обрезки (только для режима square)
	resizeCrop(direction: 'increase' | 'decrease'): void {
		if (this.cropMode() !== 'square') return;

		const crop = this.cropArea();
		const imgSize = this.imageDisplaySize();
		const delta = direction === 'increase' ? 20 : -20;

		// Максимальный размер - размер изображения
		const maxSize = Math.min(imgSize.width, imgSize.height);
		const newSize = Math.max(50, Math.min(maxSize, crop.width + delta));

		// Ограничиваем область обрезки границами изображения
		const minX = imgSize.x;
		const minY = imgSize.y;
		const maxX = imgSize.x + imgSize.width - newSize;
		const maxY = imgSize.y + imgSize.height - newSize;

		// Центрируем новую область относительно старой
		const centerX = crop.x + crop.width / 2;
		const centerY = crop.y + crop.height / 2;
		const newX = Math.max(minX, Math.min(maxX, centerX - newSize / 2));
		const newY = Math.max(minY, Math.min(maxY, centerY - newSize / 2));

		this.cropArea.set({
			x: newX,
			y: newY,
			width: newSize,
			height: newSize,
		});

		this.draw();
	}

	// Сохранение отредактированного изображения
	onSave(): void {
		console.log('PhotoEditor: onSave вызван');
		if (!this.image || !this.canvas || !this.image.complete) {
			console.error('PhotoEditor: Изображение не загружено или canvas недоступен', {
				hasImage: !!this.image,
				hasCanvas: !!this.canvas,
				imageComplete: this.image?.complete,
			});
			return;
		}

		const crop = this.cropArea();
		const imgSize = this.imageDisplaySize();

		// Используем оригинальные размеры изображения
		const naturalWidth = this.image.naturalWidth;
		const naturalHeight = this.image.naturalHeight;

		console.log('PhotoEditor: Размеры изображения', {
			naturalWidth,
			naturalHeight,
			displayWidth: imgSize.width,
			displayHeight: imgSize.height,
			crop,
		});

		// Вычисляем масштаб между отображаемым и оригинальным изображением
		const scaleX = naturalWidth / imgSize.width;
		const scaleY = naturalHeight / imgSize.height;

		// Координаты области обрезки относительно изображения на canvas
		const cropXOnCanvas = crop.x - imgSize.x;
		const cropYOnCanvas = crop.y - imgSize.y;

		// Координаты в оригинальном изображении
		const sourceX = Math.max(0, Math.floor(cropXOnCanvas * scaleX));
		const sourceY = Math.max(0, Math.floor(cropYOnCanvas * scaleY));
		const sourceWidth = Math.min(naturalWidth - sourceX, Math.floor(crop.width * scaleX));
		const sourceHeight = Math.min(naturalHeight - sourceY, Math.floor(crop.height * scaleY));

		// Размеры выходного изображения (в пикселях оригинального изображения)
		const outputWidth = sourceWidth;
		const outputHeight = sourceHeight;

		console.log('PhotoEditor: Координаты обрезки', {
			sourceX,
			sourceY,
			sourceWidth,
			sourceHeight,
			outputWidth,
			outputHeight,
		});

		// Создаем временный canvas для обрезки
		const tempCanvas = document.createElement('canvas');
		tempCanvas.width = outputWidth;
		tempCanvas.height = outputHeight;
		const tempCtx = tempCanvas.getContext('2d');

		if (!tempCtx) {
			console.error('PhotoEditor: Не удалось получить контекст canvas');
			return;
		}

		// Рисуем обрезанную часть оригинального изображения
		tempCtx.drawImage(
			this.image,
			sourceX,
			sourceY,
			sourceWidth,
			sourceHeight,
			0,
			0,
			outputWidth,
			outputHeight,
		);

		// Конвертируем в base64
		const base64 = tempCanvas.toDataURL(this.file.mimeType || 'image/png');
		if (!base64 || !base64.includes(',')) {
			console.error('PhotoEditor: Не удалось создать base64 из canvas', {
				hasBase64: !!base64,
				includesComma: base64?.includes(','),
				base64Length: base64?.length,
			});
			return;
		}

		console.log('PhotoEditor: Base64 создан, длина:', base64.length);

		// Обновляем файл с новым base64 для отправки на сервер
		const updatedFile: FileEntity = {
			...this.file,
			previewUrl: base64,
		};

		console.log('PhotoEditor: Эмитим событие save с файлом:', {
			id: updatedFile.id,
			filename: updatedFile.filename,
			hasPreviewUrl: !!updatedFile.previewUrl,
			previewUrlLength: updatedFile.previewUrl?.length,
		});

		this.save.emit(updatedFile);
	}

	onCancel(): void {
		this.cancel.emit();
	}
}
