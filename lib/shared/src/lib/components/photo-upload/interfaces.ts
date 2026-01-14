export interface FileEntity {
	id: number;
	filename: string;
	filepath: string; // Путь в nas папке
	mimeType: string;
	saved: boolean; // false при первой загрузке
	createdAt: Date;
	updatedAt: Date;
	// Для отображения превью
	previewUrl?: string; // base64 или URL
}

export interface CropArea {
	x: number;
	y: number;
	width: number;
	height: number;
}

