import { Injectable } from '@nestjs/common';
import { FileEntity } from '@ets/service';
import { FileOutput } from '../model/file.output';

/**
 * File Output Mapper - Маппер для преобразования Entity в Output
 *
 * @description Маппер для преобразования FileEntity (из lib/service) в FileOutput (GraphQL модель).
 */
@Injectable()
export class FileOutputMapper {
	/**
	 * Преобразование Entity в Output модель
	 *
	 * @param entity - FileEntity с полными данными из lib/service
	 * @returns FileOutput - GraphQL Output модель
	 */
	entityToOutput(entity: FileEntity): FileOutput {
		const output = new FileOutput();
		output.id = entity.id;
		output.filename = entity.filename;
		output.filepath =
			entity.filepath.startsWith('/') || /^https?:\/\//i.test(entity.filepath)
				? entity.filepath
				: `/${entity.filepath}`;
		output.mimeType = entity.mimeType;
		output.saved = entity.saved;
		output.createdAt = entity.createdAt;
		output.updatedAt = entity.updatedAt || undefined;
		return output;
	}
}
