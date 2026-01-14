import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class FileOutput {
	@Field(() => Int)
	id: number;

	@Field()
	filename: string;

	@Field()
	filepath: string;

	@Field()
	mimeType: string;

	@Field()
	saved: boolean;

	@Field()
	createdAt: Date;

	@Field({ nullable: true })
	updatedAt?: Date;
}
