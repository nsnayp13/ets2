import { Controller, Get, Param, UseGuards, Res, NotFoundException } from '@nestjs/common';
import { join as pathJoin, resolve as pathResolve, isAbsolute } from 'path';
import { Response } from 'express';
import { createReadStream, existsSync } from 'node:fs';
import { CoreConfig } from '@ets/config';
import { AuthGuard } from '../../guards/auth.guard';

const REL_DIR = 'uploads/refund/tmp';
const ZIP_EXT = '.zip';
/** ASCII fallback для заголовка; кириллица в filename* по RFC 5987 */
const DOWNLOAD_FILENAME_ASCII = 'Documents_refund.zip';
const DOWNLOAD_FILENAME_UTF8 = encodeURIComponent('Документы_возврат.zip');

@Controller('refund/generated-documents')
@UseGuards(AuthGuard)
export class RefundGeneratedDocumentController {
	constructor(private readonly coreConfig: CoreConfig) {}

	@Get(':token')
	async download(@Param('token') token: string, @Res() res: Response): Promise<void> {
		if (!token || token.includes('..') || token.includes('/')) {
			throw new NotFoundException('Invalid token');
		}
		const baseFolder = this.coreConfig.folderNas;
		const baseDir = isAbsolute(baseFolder)
			? baseFolder
			: pathResolve(process.cwd(), baseFolder);
		const zipPath = pathJoin(baseDir, REL_DIR, `${token}${ZIP_EXT}`);
		if (!existsSync(zipPath)) {
			throw new NotFoundException('File not found or expired');
		}
		res.setHeader('Content-Type', 'application/zip');
		res.setHeader(
			'Content-Disposition',
			`attachment; filename="${DOWNLOAD_FILENAME_ASCII}"; filename*=UTF-8''${DOWNLOAD_FILENAME_UTF8}`,
		);
		const stream = createReadStream(zipPath);
		stream.pipe(res);
	}
}
