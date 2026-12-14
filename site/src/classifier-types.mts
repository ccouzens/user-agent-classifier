export interface ClassifierLibraryMeta<TId extends string> {
	readonly id: TId;
	readonly license: string;
	readonly badge?: string;
}

export type ClassifierWorkerMessage<TId extends string> =
	| {
			readonly type: "library-result";
			readonly requestId: number;
			readonly id: TId;
			readonly data: unknown;
	  }
	| {
			readonly type: "library-error";
			readonly requestId: number;
			readonly id: TId;
			readonly message: string;
	  };
