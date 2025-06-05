import { Field, Int, ObjectType } from '@nestjs/graphql';
import { AccountBase } from './account-base.model';

@ObjectType()
export class AccountSearch extends AccountBase {}
