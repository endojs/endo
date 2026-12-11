---
"@endo/parser-pipeline": patch
---

The `PipelineConfig` types now recognizes per-language (`cjs`, `mjs`, `mts`) visitor results; this is currently supported at runtime but was not reflected in the types. No logic has changed. If all result types are the same, the `UniformVisitorResults` type may be used; otherwise the `VisitorResultsByLanguage` type provides a mapping of language to result tuple.
