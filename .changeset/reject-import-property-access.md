---
'ses': patch
---

`rejectImportExpressions` rejects any property access on `import`, including `import.source(...)`, `import.defer(...)`, the bare `import.meta` property and any future faux property of `import`, whether or not the access is then called. Engines that parse the source-phase and deferred-import proposals accept `import.source(specifier)` and `import.defer(specifier)` in script code as dynamic imports, which reached the host's module loader from inside a compartment.

This is intentionally broader than strictly necessary: source text that only incidentally contains `import.` (in a string or a comment) is now rejected too, except in a trailing `//# sourceURL=` or `//# sourceMappingURL=` comment, as module loaders and bundlers append, whose value cannot end a comment, string or template. `evadeImportExpressionTest` shares the pattern and now also rewrites `import.` to `__import__.`.
