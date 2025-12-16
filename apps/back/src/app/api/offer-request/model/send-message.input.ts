import { Field, InputType, Int } from '@nestjs/graphql';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { GraphQLUpload, FileUpload } from 'graphql-upload-ts';

@InputType()
export class SendOfferRequestMessageInput {
	@Field(() => Int)
	@IsInt()
	offerRequestId: number;

	@Field({ nullable: true })
	@IsOptional()
	@IsString()
	@MaxLength(5000)
	text?: string;

	@Field(() => GraphQLUpload, { nullable: true })
	@IsOptional()
	audioFile?: Promise<FileUpload>;

	@Field(() => GraphQLUpload, { nullable: true })
	@IsOptional()
	imageFile?: Promise<FileUpload>;
}
