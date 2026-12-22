/**
 * Types for {@link moduleSourceConfigs}.
 *
 * @module
 */

import type { GeneratorOptions } from '@babel/generator';
import type { ParseError, ParserOptions } from '@babel/parser';
import type { Visitor } from '@babel/traverse';
import type {
  AsyncParserImplementation,
  ParseOptions,
  ParseSourceMapHook,
  ParserImplementation,
} from '@endo/compartment-mapper';
import type { CjsModuleSourceRecord } from '@endo/module-source';
import type { FinalStaticModuleType } from 'ses';
import type {
  BABEL_SOURCE_TYPE_COMMONJS,
  BABEL_SOURCE_TYPE_MODULE,
  CJS_LANGUAGE,
  MJS_LANGUAGE,
  MTS_LANGUAGE,
} from '../constants.js';

/**
 * Function type that logs a message.
 */
export type LogFn = (...args: readonly any[]) => any;

/**
 * A single AST traversal pass that may optionally produce a result.
 *
 * Passes run in the order provided in `visitorFactories`, between the implicit
 * module-source analyzer (first) and the implicit module-source transform
 * (last). A pass may read the AST, mutate it, or both. If `done` is present it
 * is called immediately after that pass's own traversal, before the next pass
 * begins, so later passes see any mutations made by earlier ones.
 *
 * `done` is required unless `TResult` is `void` or `undefined`; a pass without
 * `done` contributes `undefined` to its slot in the visitor results.
 *
 * @template TResult The type of data this pass produces via `done`.
 */
export type VisitorPass<TResult = void> = [TResult] extends [void]
  ? {
      /**
       * Visitor function that traverses the AST.
       */
      visitor: Visitor;

      /**
       * Retrieves results after this pass's traversal completes.
       *
       * Called immediately after the pass's own traversal, before any
       * subsequent pass runs. Omit when the pass produces no result.
       */
      done?(): TResult;
    }
  : {
      /**
       * Visitor function that traverses the AST.
       */
      visitor: Visitor;

      /**
       * Retrieves results after this pass's traversal completes.
       *
       * Called immediately after the pass's own traversal, before any
       * subsequent pass runs.
       */
      done(): TResult;
    };

/**
 * Factory function that creates a fresh {@link VisitorPass} for each module.
 *
 * Called once per module before traversal begins. Each invocation must return
 * an instance with independent state so concurrent passes do not interfere.
 *
 * @template TResult The type of data the created pass produces.
 * @param location The module's file URL.
 * @param specifier The module specifier.
 * @returns A visitor pass
 */
export type VisitorPassFactory<TResult = void> = (
  location: string,
  specifier: string,
) => VisitorPass<TResult>;

/**
 * A {@link VisitorPassFactory} that can produce any type of result.
 */
export type AnyVisitorPassFactory = VisitorPassFactory<any>;

/**
 * The `visitorFactories` array that produces the visitor results `TResults`.
 *
 * When `TResults` is a tuple, each factory must produce the result at its
 * position. Otherwise (e.g. `unknown[]`), any factories are accepted.
 *
 * @example
 *
 * ```ts
 * type Factories = VisitorPassFactories<[Foo, Bar]>;
 * // readonly [VisitorPassFactory<Foo>, VisitorPassFactory<Bar>]
 * ```
 *
 * @template TResults - Tuple type of visitor results.
 */
export type VisitorPassFactories<TResults extends readonly unknown[]> =
  number extends TResults['length']
    ? readonly AnyVisitorPassFactory[]
    : { readonly [K in keyof TResults]: VisitorPassFactory<TResults[K]> };

/**
 * Language for ES modules
 */
export type MjsLanguage = typeof MJS_LANGUAGE;

/**
 * Language for CommonJS modules
 */
export type CjsLanguage = typeof CJS_LANGUAGE;

/**
 * Language for ESM TypeScript modules.
 *
 * Sources are stripped of type annotations via Node.js'
 * `module.stripTypeScriptTypes()` before parsing; thereafter the pipeline
 * treats them as ESM. This implies the TS sources must adhere to erasable syntax onl.
 * @see {@link https://www.typescriptlang.org/tsconfig/#erasableSyntaxOnly}
 *
 */
export type MtsLanguage = typeof MTS_LANGUAGE;

/**
 * Union of source types
 */
export type PipelineLanguage = MjsLanguage | CjsLanguage | MtsLanguage;

/**
 * Valid Babel source types
 * @internal
 */
export type BabelSourceType =
  | typeof BABEL_SOURCE_TYPE_MODULE
  | typeof BABEL_SOURCE_TYPE_COMMONJS;

/**
 * `structuredClone`-compatible record produced by the pipeline's implicit
 * module-source analysis step and sent over IPC from worker to main thread.
 *
 * `mts` resolves to the same record shape as `mjs`; the TS-strip step happens
 * before parse and is invisible to the rest of the pipeline.
 *
 * @template TLanguage The type depends on the language.
 */
export type PipelineRecord<TLanguage extends PipelineLanguage> =
  TLanguage extends MjsLanguage | MtsLanguage
    ? FinalStaticModuleType
    : TLanguage extends CjsLanguage
      ? CjsModuleSourceRecord
      : never;

/**
 * A function that finalizes a {@link PipelineRecord} into a {@link FinalStaticModuleType}
 *
 * @template TLanguage The type depends on the language.
 */
export type RecordFinalizer<TLanguage extends PipelineLanguage> = (
  record: PipelineRecord<TLanguage>,
  location: string,
  packageLocation: string,
  parseOptions?: ParseOptions,
) => FinalStaticModuleType;

/**
 * Return value of {@link createParsers}.
 *
 * Both `sync` and `async` are drop-in replacements for the `parserForLanguage`
 * option in `@endo/compartment-mapper`.
 *
 */
export interface PipelinedParsers {
  /** Synchronous parsers: Babel parse-traverse-generate on the calling thread. */
  sync: Record<PipelineLanguage, ParserImplementation>;

  /**
   * Asynchronous parsers: work is dispatched to a lazy internal worker pool.
   *
   * The pool is created on first dereference. Workers are `worker.unref()`'d
   * so they never prevent Node.js from exiting cleanly once all in-flight
   * dispatches have settled.
   */
  async: Record<PipelineLanguage, AsyncParserImplementation>;
}

/**
 * User-supplied options for `@babel/parser` which do not conflict with
 * hardcoded options.
 *
 */
export type BabelParserOptions = Omit<
  ParserOptions,
  'tokens' | 'createParenthesizedExpressions' | 'sourceType' | 'errorRecovery'
>;

/**
 * User-supplied options for `@babel/generator` which do not conflict with
 * hardcoded options.
 *
 */
export type BabelGeneratorOptions = Omit<
  GeneratorOptions,
  | 'verbatim'
  | 'preserveFormat'
  | 'retainLines'
  | 'sourceMaps'
  | 'experimental_preserveFormat'
>;

/**
 * Function to call with "Babel-recoverable" parsing errors.
 *
 * Some errors encountered during parsing are unrecoverable, and will cause the
 * parsing operation to throw an exception instead.
 *
 * @param errors - The array of parse errors.
 * @param location - The location of the module being parsed in `file://` URL
 * format.
 */
export type OnParseErrorFn = (
  errors: BabelParseError[],
  location: string,
) => void;

/**
 * Options for {@link runPipelineInWorker}.
 */
export interface RunPipelineInWorkerOptions {
  /**
   * Optional function to log messages.
   */
  log?: LogFn;

  /**
   * Optional function to hook into the source map generation.
   */
  sourceMapHook?: ParseSourceMapHook;
}

/**
 * Mapping of each {@link PipelineLanguage} to the tuple of visitor results
 * produced for modules of that language.
 *
 * Every language is present because the pipeline builds a parser for every
 * language, whether or not it was configured. A language without visitor
 * factories produces `[]`.
 *
 * @example
 *
 * ```ts
 * type Results = {
 *   mjs: [EsmAnalysis];
 *   mts: [EsmAnalysis];
 *   cjs: [CjsAnalysis];
 * };
 * ```
 */
export type VisitorResultsByLanguage = {
  [L in PipelineLanguage]: readonly unknown[];
};

/**
 * A {@link VisitorResultsByLanguage} in which every language produces the same
 * tuple of visitor results.
 *
 * @example
 *
 * ```ts
 * type Results = UniformVisitorResults<[Analysis]>;
 * // { mjs: [Analysis]; cjs: [Analysis]; mts: [Analysis] }
 * ```
 *
 * @template T - Tuple type of visitor results shared by all languages.
 */
export type UniformVisitorResults<T extends readonly unknown[]> = {
  [L in PipelineLanguage]: T;
};

/**
 * Describes the visitor results delivered to {@link OnModuleCompleteFn}.
 *
 * Either a {@link VisitorResultsByLanguage} mapping, or a tuple, which is
 * shorthand for {@link UniformVisitorResults} of that tuple.
 */
export type VisitorResultsSpec = readonly unknown[] | VisitorResultsByLanguage;

/**
 * Resolves the tuple of visitor results produced for language `L` from a
 * {@link VisitorResultsSpec}.
 *
 * @template T - The visitor results spec.
 * @template L - The pipeline language.
 */
export type VisitorResultsFor<
  T extends VisitorResultsSpec,
  L extends PipelineLanguage,
> = T extends readonly unknown[]
  ? T
  : T extends VisitorResultsByLanguage
    ? T[L]
    : never;

/** `true` if `T` is a tuple (fixed length) rather than an array. */
type IsTuple<T extends readonly unknown[]> = number extends T['length']
  ? false
  : true;

/** `true` if `T` is a tuple with at least one element. */
type IsNonEmptyTuple<T extends readonly unknown[]> = [T] extends [readonly []]
  ? false
  : IsTuple<T>;

/**
 * `true` if any language's visitor results are a tuple, i.e. the caller has
 * declared the results their factories produce.
 */
type IsTypedVisitorResults<T extends VisitorResultsSpec> = true extends {
  [L in PipelineLanguage]: IsTuple<VisitorResultsFor<T, L>>;
}[PipelineLanguage]
  ? true
  : false;

/**
 * The visitor results shared by every language, or `never` if they differ.
 */
type SharedVisitorResults<T extends VisitorResultsSpec> =
  T extends readonly unknown[]
    ? T
    : T extends VisitorResultsByLanguage
      ? [T['mjs'], T['mjs']] extends [T['cjs'], T['mts']]
        ? [T['cjs'], T['mts']] extends [T['mjs'], T['mjs']]
          ? T['mjs']
          : never
        : never
      : never;

/**
 * Type of a `visitorFactories` slot that must not contribute factories: when
 * results are typed, shared and per-language factories cannot be mixed,
 * because the pipeline concatenates them and shifts result positions.
 */
type NoVisitorFactories<IsTyped extends boolean> = IsTyped extends true
  ? readonly []
  : readonly AnyVisitorPassFactory[];

/**
 * Fields shared by {@link PipelineConfig} (top-level / shared) and
 * {@link PipelineLanguageConfig} (per-language `mjs`/`cjs`/`mts` overrides),
 * other than `visitorFactories`.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 * @template TLanguage - Languages whose modules this config's
 *   `onModuleComplete` receives.
 */
export interface BasePipelineConfig<
  TVisitorResults extends VisitorResultsSpec = unknown[],
  TLanguage extends PipelineLanguage = PipelineLanguage,
> {
  /**
   * Shared callback before processing starts (async path only).
   */
  onModuleStart?: OnModuleStartFn;

  /**
   * Shared callback after each module is fully processed.
   *
   * This is called _after_ {@link onParseError}.
   */
  onModuleComplete?: OnModuleCompleteFn<TVisitorResults, TLanguage>;

  /**
   * Shared callback called if a parsing a module results in "Babel-recoverable" `ParseError`s.
   *
   * You may elect to throw from this function to abort the parsing operation even on recoverable errors.
   *
   * This is called _before_ {@link onModuleComplete}.
   */
  onParseError?: OnParseErrorFn;

  /**
   * Options for `@babel/parser`.
   */
  babelParserOptions?: BabelParserOptions;

  /**
   * Options for `@babel/generator`.
   */
  babelGeneratorOptions?: BabelGeneratorOptions;

  /**
   * Logging function.
   */
  log?: LogFn;
}

/**
 * Per-language configuration overrides.
 *
 * A per-language `onModuleComplete` receives only modules of `TLanguage`, so
 * its `visitorResults` are typed as that language's entry in
 * `TVisitorResults`.
 *
 * @template TLanguage - The pipeline language.
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
export interface PipelineLanguageConfig<
  TLanguage extends PipelineLanguage,
  TVisitorResults extends VisitorResultsSpec = unknown[],
> extends BasePipelineConfig<TVisitorResults, TLanguage> {
  /**
   * Visitor pass factories that run only for `TLanguage`, after any
   * top-level (shared) factories.
   *
   * When `TVisitorResults` is typed, these must produce exactly this
   * language's results, and top-level factories must not be used.
   */
  visitorFactories?: VisitorPassFactories<
    VisitorResultsFor<TVisitorResults, TLanguage>
  >;

  /**
   * Main-thread finalizer for this language.
   *
   * Typically used for CJS to attach an `execute` closure, as well as providing
   * `__dirname` and `__filename` values.
   */
  finalizeRecord?: RecordFinalizer<TLanguage>;
}

/**
 * Output shape for a single language inside {@link FinalPipelineConfig}.
 *
 * Differs from {@link PipelineLanguageConfig} in that `visitorFactories`
 * is a homogeneous array rather than a tuple-mapped over `TVisitorResults`.
 * `definePipelineConfig` concatenates shared and per-language factories at
 * runtime, so the per-position typing of `TVisitorResults` no longer applies
 * to the merged result.
 *
 * @template TLanguage - The pipeline language.
 * @template TVisitorResults - Visitor results per language (still threaded
 *   through `onModuleComplete`); see {@link VisitorResultsSpec}.
 */
export interface FinalPipelineLanguageConfig<
  TLanguage extends PipelineLanguage,
  TVisitorResults extends VisitorResultsSpec = unknown[],
> extends BasePipelineConfig<TVisitorResults, TLanguage> {
  /** Merged visitor factories. Per-position typing is not preserved. */
  visitorFactories: AnyVisitorPassFactory[];

  /** Main-thread finalizer for this language. */
  finalizeRecord?: RecordFinalizer<TLanguage>;
}

/**
 * A function that is called after a module has been fully parsed, analyzed, and transformed.
 *
 * When `TVisitorResults` differs per language, narrow on `data.language` to
 * get that language's `visitorResults`.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 * @template TLanguage - Languages whose modules this callback receives.
 */
export type OnModuleCompleteFn<
  TVisitorResults extends VisitorResultsSpec = unknown[],
  TLanguage extends PipelineLanguage = PipelineLanguage,
> = (data: ModuleCompleteData<TVisitorResults, TLanguage>) => void;

/**
 * A function that is called before a module is parsed, analyzed, and transformed.
 * @param location The module's file URL.
 */
export type OnModuleStartFn = (location: string) => void;

/**
 * A {@link PipelineConfig} whose factories are all top-level (shared by every
 * language).
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
interface SharedFactoriesPipelineConfig<
  TVisitorResults extends VisitorResultsSpec,
> extends BasePipelineConfig<TVisitorResults> {
  /**
   * Visitor pass factories that run for every language. Passes run in the
   * order provided, between the implicit module-source analyzer and the
   * implicit module-source transform.
   */
  visitorFactories?: VisitorPassFactories<
    SharedVisitorResults<TVisitorResults>
  >;

  /** ESM-specific overrides. */
  mjs?: SharedFactoriesPipelineLanguageConfig<MjsLanguage, TVisitorResults>;

  /** CJS-specific overrides (commonly includes `finalizeRecord`). */
  cjs?: SharedFactoriesPipelineLanguageConfig<CjsLanguage, TVisitorResults>;

  /** ESM-TypeScript-specific overrides. */
  mts?: SharedFactoriesPipelineLanguageConfig<MtsLanguage, TVisitorResults>;
}

/**
 * A per-language override within a {@link SharedFactoriesPipelineConfig}.
 *
 * @template TLanguage - The pipeline language.
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
interface SharedFactoriesPipelineLanguageConfig<
  TLanguage extends PipelineLanguage,
  TVisitorResults extends VisitorResultsSpec,
> extends Omit<
  PipelineLanguageConfig<TLanguage, TVisitorResults>,
  'visitorFactories'
> {
  /**
   * Must be empty when `TVisitorResults` is typed; the top-level factories
   * already produce this language's results.
   */
  visitorFactories?: NoVisitorFactories<
    IsTuple<VisitorResultsFor<TVisitorResults, TLanguage>>
  >;
}

/**
 * A {@link PipelineConfig} whose factories are all per-language.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
interface PerLanguageFactoriesPipelineConfig<
  TVisitorResults extends VisitorResultsSpec,
> extends BasePipelineConfig<TVisitorResults> {
  /**
   * Must be empty when `TVisitorResults` is typed; each language's factories
   * produce that language's results.
   */
  visitorFactories?: NoVisitorFactories<IsTypedVisitorResults<TVisitorResults>>;

  /** ESM-specific overrides. */
  mjs?: PipelineLanguageConfig<MjsLanguage, TVisitorResults>;

  /** CJS-specific overrides (commonly includes `finalizeRecord`). */
  cjs?: PipelineLanguageConfig<CjsLanguage, TVisitorResults>;

  /**
   * ESM-TypeScript-specific overrides.
   *
   * Sources are stripped of type annotations before parse; otherwise treated
   * as ESM. Requires Node.js v22.13.0 / v23.2.0+.
   */
  mts?: PipelineLanguageConfig<MtsLanguage, TVisitorResults>;
}

/**
 * User-provided pipeline configuration provided to {@link createParsers}.
 *
 * Shared fields apply to all language configs. Per-language overrides in `mjs`
 * / `cjs` / `mts` are merged on top of the shared values (per-language wins
 * over shared). Per-language factories run after the top-level factories.
 *
 * When `TVisitorResults` is typed, `visitorFactories` are checked against it:
 * either every factory is top-level (which requires every language to produce
 * the same results), or every factory is per-language. Language blocks remain
 * optional here because async consumers supply their factories in the worker;
 * see {@link WorkerPipelineConfig}.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
export type PipelineConfig<
  TVisitorResults extends VisitorResultsSpec = unknown[],
> =
  | SharedFactoriesPipelineConfig<TVisitorResults>
  | PerLanguageFactoriesPipelineConfig<TVisitorResults>;

/**
 * Single configuration object accepted by {@link createParsers}.
 *
 * Extends {@link PipelineConfig} with pool/worker options. The four
 * pool-related fields are only meaningful when `.async` is dereferenced; they
 * are silently ignored for sync-only consumers.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
export type CreateParsersConfig<
  TVisitorResults extends VisitorResultsSpec = unknown[],
> = PipelineConfig<TVisitorResults> & ParserPoolConfig;

/**
 * Pool/worker options accepted by {@link createParsers}.
 */
interface ParserPoolConfig {
  /**
   * URL of the consumer-provided worker script.
   *
   * Required only when `.async` is first dereferenced. Sync-only consumers
   * may omit it entirely.
   */
  workerScript?: URL | string;

  /** Serializable data passed to each worker via `workerData`. */
  workerData?: unknown;

  /** Maximum number of concurrent workers. Defaults to `availableParallelism() - 1`. */
  maxWorkers?: number;

  /** How long (ms) idle workers survive before termination. Defaults to 1000. */
  idleTimeout?: number;
}

/**
 * The Babel options of {@link BasePipelineConfig}, which are meaningful inside
 * a worker thread.
 */
type WorkerBabelConfig = Pick<
  BasePipelineConfig,
  'babelParserOptions' | 'babelGeneratorOptions'
>;

/**
 * The subset of {@link PipelineLanguageConfig} fields that are meaningful
 * inside a worker thread: Babel options and factory arrays only.
 *
 * Lifecycle hooks (`onModuleStart`, `onModuleComplete`), `log`, and
 * `finalizeRecord` are main-thread concerns and are intentionally excluded.
 *
 * @template TLanguage - The pipeline language.
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
export type WorkerPipelineLanguageConfig<
  TLanguage extends PipelineLanguage = PipelineLanguage,
  TVisitorResults extends VisitorResultsSpec = unknown[],
> = WorkerBabelConfig &
  Pick<PipelineLanguageConfig<TLanguage, TVisitorResults>, 'visitorFactories'>;

/**
 * Languages whose visitor results are a non-empty tuple, and which therefore
 * need factories.
 */
type LanguagesNeedingFactories<TVisitorResults extends VisitorResultsSpec> = {
  [L in PipelineLanguage]: IsNonEmptyTuple<
    VisitorResultsFor<TVisitorResults, L>
  > extends true
    ? L
    : never;
}[PipelineLanguage];

/**
 * A {@link WorkerPipelineConfig} whose factories are all top-level. Not
 * available (`never`) when languages produce different results.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
type SharedFactoriesWorkerPipelineConfig<
  TVisitorResults extends VisitorResultsSpec,
> = [SharedVisitorResults<TVisitorResults>] extends [never]
  ? never
  : WorkerBabelConfig &
      (IsNonEmptyTuple<SharedVisitorResults<TVisitorResults>> extends true
        ? {
            visitorFactories: VisitorPassFactories<
              SharedVisitorResults<TVisitorResults>
            >;
          }
        : {
            visitorFactories?: VisitorPassFactories<
              SharedVisitorResults<TVisitorResults>
            >;
          }) & {
        [L in PipelineLanguage]?: WorkerBabelConfig & {
          visitorFactories?: NoVisitorFactories<
            IsTuple<VisitorResultsFor<TVisitorResults, L>>
          >;
        };
      };

/**
 * A {@link WorkerPipelineConfig} whose factories are all per-language. Every
 * language that produces results must be present, with factories.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
type PerLanguageFactoriesWorkerPipelineConfig<
  TVisitorResults extends VisitorResultsSpec,
> = WorkerBabelConfig & {
  visitorFactories?: NoVisitorFactories<IsTypedVisitorResults<TVisitorResults>>;
} & {
  [L in LanguagesNeedingFactories<TVisitorResults>]: WorkerBabelConfig &
    Required<
      Pick<PipelineLanguageConfig<L, TVisitorResults>, 'visitorFactories'>
    >;
} & {
  [L in Exclude<
    PipelineLanguage,
    LanguagesNeedingFactories<TVisitorResults>
  >]?: WorkerPipelineLanguageConfig<L, TVisitorResults>;
};

/**
 * Configuration accepted by {@link runPipelineInWorker}.
 *
 * Restricts {@link PipelineConfig} to only the fields that workers actually
 * consume. Lifecycle hooks, loggers, and record finalizers are main-thread
 * concerns and are excluded — passing them would have no effect inside a
 * worker thread.
 *
 * When `TVisitorResults` is typed, `visitorFactories` are checked against it
 * as in {@link PipelineConfig}, and additionally every language that produces
 * results must have factories.
 *
 * @example
 *
 * ```ts
 * const config: WorkerPipelineConfig<UniformVisitorResults<[Analysis]>> = {
 *   mjs: { visitorFactories: [createAnalysisPass] },
 *   cjs: { visitorFactories: [createAnalysisPass] },
 *   mts: { visitorFactories: [createAnalysisPass] },
 * };
 * ```
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 */
export type WorkerPipelineConfig<
  TVisitorResults extends VisitorResultsSpec = unknown[],
> =
  | SharedFactoriesWorkerPipelineConfig<TVisitorResults>
  | PerLanguageFactoriesWorkerPipelineConfig<TVisitorResults>;

/**
 * Data passed to the `onModuleComplete` callback after a module of a single
 * language has been fully processed.
 *
 * @template TLanguage - The language of the module.
 * @template TResults - Tuple type of visitor results, positionally
 *   corresponding to the `visitorFactories` used for `TLanguage`.
 */
export interface LanguageModuleCompleteData<
  TLanguage extends PipelineLanguage = PipelineLanguage,
  TResults extends readonly unknown[] = unknown[],
> {
  /** The module's file URL. */
  location: string;
  /** The module specifier. */
  specifier: string;
  /** The language of the module. */
  language: TLanguage;
  /**
   * Results from each visitor pass, in the same order as `visitorFactories`.
   * Passes that omit `done` contribute `undefined` to their slot.
   */
  visitorResults: TResults;
}

/**
 * Data passed to the `onModuleComplete` callback after a module has been fully
 * processed.
 *
 * A union discriminated by `language`; narrowing on `language` narrows
 * `visitorResults` to that language's entry in `TVisitorResults`.
 *
 * @template TVisitorResults - Visitor results per language; see
 *   {@link VisitorResultsSpec}.
 * @template TLanguage - Languages included in the union.
 */
export type ModuleCompleteData<
  TVisitorResults extends VisitorResultsSpec = unknown[],
  TLanguage extends PipelineLanguage = PipelineLanguage,
> = {
  [L in TLanguage]: LanguageModuleCompleteData<
    L,
    VisitorResultsFor<TVisitorResults, L>
  >;
}[TLanguage];

/**
 * In practice, {@link ParseError} is always an {@link Error}.
 */
export type BabelParseError = ParseError & Error;

export type { Visitor };
