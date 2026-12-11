import { expectAssignable, expectError, expectType } from 'tsd';
import type {
  ModuleCompleteData,
  OnModuleCompleteFn,
  PipelineConfig,
  UniformVisitorResults,
  VisitorPass,
  VisitorPassFactories,
  VisitorPassFactory,
  VisitorResultsFor,
  WorkerPipelineConfig,
} from '../index.js';
import { createParsers } from '../index.js';

type EsmResult = { esm: true };
type CjsResult = { cjs: true };

type ByLanguage = {
  mjs: [EsmResult];
  cjs: [CjsResult];
  mts: [];
};

// #region VisitorResultsFor

expectType<[EsmResult]>(
  null as unknown as VisitorResultsFor<[EsmResult], 'cjs'>,
);
expectType<[CjsResult]>(
  null as unknown as VisitorResultsFor<ByLanguage, 'cjs'>,
);
expectType<[]>(null as unknown as VisitorResultsFor<ByLanguage, 'mts'>);
// #endregion

// #region Default: untyped results

expectAssignable<OnModuleCompleteFn>(({ visitorResults }) => {
  expectType<unknown[]>(visitorResults);
});
// #endregion

// #region Tuple shorthand applies to every language

expectAssignable<OnModuleCompleteFn<[EsmResult]>>(
  ({ visitorResults: [result] }) => {
    expectType<EsmResult>(result);
  },
);

expectType<ModuleCompleteData<UniformVisitorResults<[EsmResult]>>>(
  null as unknown as ModuleCompleteData<[EsmResult]>,
);
// #endregion

// #region Per-language results: narrow on `language`

expectAssignable<OnModuleCompleteFn<ByLanguage>>(data => {
  if (data.language === 'mjs') {
    expectType<[EsmResult]>(data.visitorResults);
  } else if (data.language === 'cjs') {
    expectType<[CjsResult]>(data.visitorResults);
  } else {
    expectType<'mts'>(data.language);
    expectType<[]>(data.visitorResults);
  }
});

// A language that produces no results makes the first result possibly
// `undefined`, so destructuring into it without narrowing fails.
type MissingMts = { mjs: [EsmResult]; cjs: [EsmResult]; mts: [] };

expectAssignable<OnModuleCompleteFn<MissingMts>>(
  ({ visitorResults: [result] }) => {
    expectType<EsmResult | undefined>(result);
  },
);

expectError(
  expectAssignable<OnModuleCompleteFn<MissingMts>>(
    ({ visitorResults: [{ esm }] }) => {
      expectAssignable<unknown>(esm);
    },
  ),
);
// #endregion

// #region Per-language onModuleComplete receives only its language

expectAssignable<PipelineConfig<ByLanguage>>({
  cjs: {
    onModuleComplete: ({ language, visitorResults }) => {
      expectType<'cjs'>(language);
      expectType<[CjsResult]>(visitorResults);
    },
  },
});
// #endregion

// #region createParsers infers results from an annotated onModuleComplete

{
  const onModuleComplete: OnModuleCompleteFn<ByLanguage> = () => {};
  createParsers({ onModuleComplete });
}

{
  const onModuleComplete: OnModuleCompleteFn<[EsmResult]> = () => {};
  createParsers({ onModuleComplete });
}

// Mismatched results are rejected
{
  const onModuleComplete: OnModuleCompleteFn<ByLanguage> = () => {};
  expectError(createParsers<[EsmResult]>({ onModuleComplete }));
}
// #endregion

// #region VisitorPass: `done` is required when the pass produces a result

expectAssignable<VisitorPass>({ visitor: {} });
expectAssignable<VisitorPass<undefined>>({ visitor: {} });
expectAssignable<VisitorPass<EsmResult>>({
  visitor: {},
  done: () => ({ esm: true }),
});
expectError(expectAssignable<VisitorPass<EsmResult>>({ visitor: {} }));
// #endregion

// #region VisitorPassFactories

declare const createEsm: VisitorPassFactory<EsmResult>;
declare const createCjs: VisitorPassFactory<CjsResult>;
declare const createNoResult: VisitorPassFactory;

expectType<
  readonly [VisitorPassFactory<EsmResult>, VisitorPassFactory<CjsResult>]
>(null as unknown as VisitorPassFactories<[EsmResult, CjsResult]>);

expectAssignable<VisitorPassFactories<unknown[]>>([createEsm, createNoResult]);
// #endregion

// #region PipelineConfig: untyped results accept any factories

expectAssignable<PipelineConfig>({
  visitorFactories: [createNoResult, createEsm],
  mjs: { visitorFactories: [createCjs] },
});
// #endregion

// #region PipelineConfig: shared factories

expectAssignable<PipelineConfig<[EsmResult]>>({
  visitorFactories: [createEsm],
});
expectAssignable<PipelineConfig<[EsmResult]>>({
  visitorFactories: [() => createEsm('', '')],
});

// factory produces the wrong result
expectError(
  expectAssignable<PipelineConfig<[EsmResult]>>({
    visitorFactories: [createCjs],
  }),
);

// `done` is required when the pass produces a result
expectError(
  expectAssignable<PipelineConfig<[EsmResult]>>({
    visitorFactories: [() => ({ visitor: {} })],
  }),
);

// too many factories
expectError(
  expectAssignable<PipelineConfig<[EsmResult]>>({
    visitorFactories: [createEsm, createEsm],
  }),
);

// shared and per-language factories cannot be mixed
expectError(
  expectAssignable<PipelineConfig<[EsmResult]>>({
    visitorFactories: [createEsm],
    mjs: { visitorFactories: [createEsm] },
  }),
);
// #endregion

// #region PipelineConfig: per-language factories

expectAssignable<PipelineConfig<ByLanguage>>({
  mjs: { visitorFactories: [createEsm] },
  cjs: { visitorFactories: [createCjs] },
});

// languages produce different results, so no shared factories
expectError(
  expectAssignable<PipelineConfig<ByLanguage>>({
    visitorFactories: [createEsm],
  }),
);

// `cjs` factory produces the wrong result
expectError(
  expectAssignable<PipelineConfig<ByLanguage>>({
    cjs: { visitorFactories: [createEsm] },
  }),
);

// `mts` produces no results
expectError(
  expectAssignable<PipelineConfig<ByLanguage>>({
    mts: { visitorFactories: [createEsm] },
  }),
);

// Language blocks stay optional: async consumers supply factories in the
// worker, and only hooks on the main thread.
expectAssignable<PipelineConfig<ByLanguage>>({ onModuleComplete: () => {} });
// #endregion

// #region WorkerPipelineConfig: every language producing results needs factories

type Uniform = UniformVisitorResults<[EsmResult]>;

expectAssignable<WorkerPipelineConfig<Uniform>>({
  mjs: { visitorFactories: [createEsm] },
  cjs: { visitorFactories: [createEsm] },
  mts: { visitorFactories: [createEsm] },
});

expectAssignable<WorkerPipelineConfig<Uniform>>({
  visitorFactories: [createEsm],
});

// `mts` is missing
expectError(
  expectAssignable<WorkerPipelineConfig<Uniform>>({
    mjs: { visitorFactories: [createEsm] },
    cjs: { visitorFactories: [createEsm] },
  }),
);

// `mts` has no factories
expectError(
  expectAssignable<WorkerPipelineConfig<Uniform>>({
    mjs: { visitorFactories: [createEsm] },
    cjs: { visitorFactories: [createEsm] },
    mts: {},
  }),
);

// no factories at all
expectError(expectAssignable<WorkerPipelineConfig<Uniform>>({}));

// A language producing `[]` may be omitted.
expectAssignable<WorkerPipelineConfig<ByLanguage>>({
  mjs: { visitorFactories: [createEsm] },
  cjs: { visitorFactories: [createCjs] },
});

// `cjs` is missing
expectError(
  expectAssignable<WorkerPipelineConfig<ByLanguage>>({
    mjs: { visitorFactories: [createEsm] },
  }),
);

// Untyped worker configs are unconstrained.
expectAssignable<WorkerPipelineConfig>({});
expectAssignable<WorkerPipelineConfig>({
  visitorFactories: [createNoResult],
  mts: { visitorFactories: [createEsm] },
});

// #endregion
