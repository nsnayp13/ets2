export interface GqlFormGeneratorSchema {
	name: string;
	entityName: string;
	entityOutputType: string;
	entityCreateInputType?: string;
	entityUpdateInputType?: string;
	entityDeleteInputType?: string;
	gqlQueryName: string;
	gqlQueryConst: string;
	gqlCreateMutationName?: string;
	gqlCreateMutationConst?: string;
	gqlUpdateMutationName?: string;
	gqlUpdateMutationConst?: string;
	gqlDeleteMutationName?: string;
	gqlDeleteMutationConst?: string;
	responseField: string;
	canCreate?: boolean;
	canUpdate?: boolean;
	canDelete?: boolean;
	entityDisplayName: string;
	dest?: string;
}














