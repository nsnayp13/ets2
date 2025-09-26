import { Module } from '@nestjs/common';
import { BullBoardConfig } from './bull-board.config';

@Module({
	providers: [BullBoardConfig],
	exports: [BullBoardConfig],
})
export class BullBoardConfigModule {}
