import { Injectable } from '@nestjs/common';
import { TokenEntity } from '@ets/service';
import { ExtApiTokenOutput } from '../model/ext-api-token.output';

@Injectable()
export class ExtApiTokenOutputMapper {
	entityToOutput(entity: TokenEntity): ExtApiTokenOutput {
		return {
			access: entity.access,
			secret: entity.secret,
		};
	}
}
