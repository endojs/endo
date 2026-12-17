/**
 * Provides {@link definePipelineConfig}, which merges shared and per-language
 * user configuration into a {@link FinalPipelineConfig}.
 *
 * Language-specific defaults (e.g. the CJS record finalizer) are read from
 * the {@link LANGUAGES} registry.
 *
 * @module
 */

/**
 * @import {
 *   PipelineConfig,
 *   FinalPipelineLanguageConfig,
 *   PipelineLanguageConfig,
 *   PipelineLanguage,
 *   RecordFinalizer,
 *   VisitorPassFactory,
 *   VisitorResultsSpec,
 * } from './types/pipeline.js'
 * @import {FinalPipelineConfig} from './types/internal.js'
 */

import { LANGUAGES } from './languages.js';

const { entries, fromEntries } = Object;

/**
 * Merges shared pipeline options with per-language overrides into a single
 * {@link FinalPipelineLanguageConfig}.
 *
 * Precedence (highest to lowest):
 *   1. Per-language value (from `perLangExtras`)
 *   2. Shared value (from `sharedFields`)
 *   3. Registry default (`defaultFinalize` for `finalizeRecord`)
 *
 * @template {PipelineLanguage} TLanguage
 * @template {VisitorResultsSpec} [TVisitorResults=unknown[]]
 * @param {PipelineLanguageConfig<TLanguage, TVisitorResults>} sharedFields
 * @param {Partial<FinalPipelineLanguageConfig<TLanguage, TVisitorResults>>} perLangExtras
 * @param {RecordFinalizer<TLanguage> | undefined} defaultFinalize
 * @returns {FinalPipelineLanguageConfig<TLanguage, TVisitorResults>}
 */
const mergePerLanguageConfig = (
  sharedFields,
  perLangExtras,
  defaultFinalize,
) => {
  const {
    visitorFactories: sharedVisitorFactories,
    onModuleComplete: sharedOnModuleComplete,
    onModuleStart: sharedOnModuleStart,
    onParseError: sharedOnParseError,
    babelParserOptions: sharedBabelParserOptions,
    babelGeneratorOptions: sharedBabelGeneratorOptions,
    log: sharedLog,
  } = sharedFields;

  const {
    visitorFactories: langVisitorFactories = [],
    onModuleComplete: langOnModuleComplete,
    onModuleStart: langOnModuleStart,
    onParseError: langOnParseError,
    babelParserOptions: langBabelParserOptions,
    babelGeneratorOptions: langBabelGeneratorOptions,
    log: langLog,
    finalizeRecord: langFinalizeRecord,
  } = perLangExtras;

  /**
   * @param {Record<string, any>} obj
   * @returns {Record<string, any>}
   */
  const unlessEmpty = obj => {
    return fromEntries(entries(obj).filter(([_, v]) => v !== undefined));
  };

  return {
    visitorFactories: /** @type {VisitorPassFactory<unknown>[]} */ ([
      ...new Set([
        ...(sharedVisitorFactories ?? []),
        ...(langVisitorFactories ?? []),
      ]),
    ]),
    ...unlessEmpty({
      onModuleComplete: langOnModuleComplete ?? sharedOnModuleComplete,
      onModuleStart: langOnModuleStart ?? sharedOnModuleStart,
      onParseError: langOnParseError ?? sharedOnParseError,
      babelParserOptions: langBabelParserOptions ?? sharedBabelParserOptions,
      babelGeneratorOptions:
        langBabelGeneratorOptions ?? sharedBabelGeneratorOptions,
      log: langLog ?? sharedLog,
      finalizeRecord: langFinalizeRecord ?? defaultFinalize,
    }),
  };
};

/**
 * Merges shared and per-language user configuration into a
 * {@link FinalPipelineConfig} covering every registered language.
 *
 * Per-language overrides win over shared values; language registry defaults
 * (e.g. `defaultCjsFinalizeRecord` for CJS) fill in what neither provides.
 *
 * @template {VisitorResultsSpec} [TVisitorResults=unknown[]]
 * @param {PipelineConfig<TVisitorResults>} [extras]
 * @returns {FinalPipelineConfig<TVisitorResults>}
 */
export const definePipelineConfig = (extras = {}) => {
  const {
    visitorFactories: sharedVisitorFactories = [],
    onModuleComplete: sharedOnModuleComplete,
    onModuleStart: sharedOnModuleStart,
    onParseError: sharedOnParseError,
    babelParserOptions: sharedBabelParserOptions,
    babelGeneratorOptions: sharedBabelGeneratorOptions,
    log: sharedLog,
    ...perLanguageExtras
  } = extras;

  const sharedFields = {
    visitorFactories: sharedVisitorFactories,
    onModuleComplete: sharedOnModuleComplete,
    onModuleStart: sharedOnModuleStart,
    onParseError: sharedOnParseError,
    babelParserOptions: sharedBabelParserOptions,
    babelGeneratorOptions: sharedBabelGeneratorOptions,
    log: sharedLog,
  };

  return /** @type {FinalPipelineConfig<TVisitorResults>} */ (
    /** @type {unknown} */ (
      fromEntries(
        entries(LANGUAGES).map(([language, langDef]) => {
          const userExtras = perLanguageExtras[language] ?? {};
          return [
            language,
            mergePerLanguageConfig(
              sharedFields,
              userExtras,
              langDef.defaultFinalizeRecord,
            ),
          ];
        }),
      )
    )
  );
};
