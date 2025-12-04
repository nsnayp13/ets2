import { Injectable } from '@nestjs/common';
import * as path from 'path';

/**
 * Утилиты для работы с файлами записей звонков
 */
@Injectable()
export class BitrixFileUtils {
	/**
	 * Формирует путь к файлу записи звонка
	 * Добавляет префикс nas/ к linkRecord из БД
	 */
	findCallRecordFile(linkRecord: string): string | null {
		// Убираем ведущий слэш, если есть
		const cleanPath = linkRecord.startsWith('/') ? linkRecord.slice(1) : linkRecord;

		// Формируем полный путь: nas/ + linkRecord
		return path.resolve(process.cwd(), 'nas', cleanPath);
	}
}
