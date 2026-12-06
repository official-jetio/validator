# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [3.1.1] - 2026-12-06
- Fix: ESM entry is now `index.mjs` and CJS is `index.cjs`, so named imports work on all supported Node versions.
- Fix: types resolve correctly under `node16`/`nodenext` (bundled `.d.mts` / `.d.cts`).
- Smaller package: removed unbundled declaration files.

## [3.1.0] - 2026-11-16

### Added
- Editor autocomplete for built-in format names when a schema is typed as `SchemaDefinition` or passed to the `compile` methods (for example `{ format: "date-time" }`). Custom formats registered with `addFormat` are still accepted.

### Changed
Several built-in formats now follow their specifications more closely. Review any schema that relies on the formats below.

Scope: unless noted otherwise, changes apply to `formatMode: "full"`. The `ipv6`, `uri-template`, `iri`, `iri-reference`, `url`, `idn-email`, `idn-hostname`, `int32` and `int64` changes apply in both modes. Fast mode stays deliberately lenient (for example `date` does not check the day of the month), but it no longer rejects valid values (see "Fast mode" below).

Stricter (values that used to pass may now fail):
- `int32` / `int64`: these formats are now actually enforced on numbers. Previously they were never applied, so any number passed. `int32` now requires an integer within the 32-bit range, and `int64` requires an integer. Because JavaScript numbers cannot represent the full 64-bit range, `int64` has no range check. The formats apply to `number` and `integer` data. If your values arrive as strings, enable `coerceTypes` so they are converted before the format check runs.
- `date-time` / `time`: offsets must be `+HH:MM` (`+0100` and `+01` are rejected), hour `24` is rejected, and a leap second (`:60`) is only accepted at 23:59:60 UTC.
- `iso-time` / `iso-date-time`: out-of-range timezone offsets (such as `+99:99`) are rejected.
- `uri` / `uri-reference`: an invalid port (`http://example.com:abc/path`) is rejected, and `uri-reference` no longer accepts `"` in paths.
- `iri` / `iri-reference`: malformed percent-encoding is rejected.
- `url`: hostnames cannot start or end with `-` or have a label over 63 characters, and the user-info part can no longer contain `/`, `?`, `#` or `@`.

More permissive (values that used to fail may now pass):
- `uri`: an empty path is accepted (`a:`).
- `uri-reference`: empty references are accepted (`""`, `#fragment`, `?query=1`).
- `ipv6`: IPv4-embedded forms are accepted (`::ffff:192.168.0.1`).
- `uri-template`: dots in variable names are accepted (`{a.b}`).
- `idn-email` / `idn-hostname`: non-ASCII addresses and hostnames are accepted (approximate IDNA checks).
- `url`: `localhost`, private and loopback IPs, addresses ending in `.0`/`.255`, a query or fragment directly after the host, and one-digit ports are accepted.

Fast mode (values that used to fail may now pass):
- `time` / `date-time`: timezone offsets up to ±23:59 are accepted (previously ±12:00), as are leap seconds (`:60`) and fractional seconds of any length.
- `iso-time` / `iso-date-time`: timezone offsets and leap seconds are now accepted, matching full mode.
- `uri-reference`: empty references (`""`, `#fragment`, `?query=1`) are accepted.

### Fixed
- `url` validation no longer becomes slow on very long inputs.
- Fixed format validation problems in `uri`, `uri-reference`, `ipv6`, `uri-template`, `iri` and `date-time`, reported by [trackoor](https://github.com/trackoor) ([UCSB PLSE](https://ucsbplse.github.io/)).

## [3.0.1] - 2026-09-19
### Changed
- ```npx jet-meta load``` now emits strictly es modules, it generates a `loader.mjs` file and a `loader.d.mts` file

## [3.0.0] - 2026-09-03

### Changed
- All forms of strict mode (`strict`, `strictSchema`, `strictTypes`, `strictRequired`) now collect every error and throw once, instead of throwing on the first error. The thrown message groups issues by category and is prefixed with the schema `$id` when present.
- `removeAdditional`, `useDefaults`, and `coerceTypes` now modify the data being validated. Clone your input first if you need the original.
- A `default` reachable only through `oneOf`, `anyOf`, `not`, or `if` is now a compile error rather than silently ignored, since applying it would change which branch matches.
- `coerceTypes: "array"` now unwraps single-element arrays as well as wrapping scalars, so `["10"]` satisfies `{type: "number"}`.
- `coerceTypes: "array"` wraps `null` into `[null]` instead of skipping it.
- `strictNumbers` default is now `false`. When on it enforces finite numbers and proper floating-point precision handling; a default `strict: true` instance still applies these checks.
- `pattern` and `patternProperties` now compile with the Unicode (`u`) flag, so malformed patterns fail at compile time and matching is Unicode-correct.
- In `allErrors` mode a validator's `errors` is now `null` on success instead of `[]`.
- The `code` custom keyword context (`CodeContext`) changed shape. Removed `accessPattern` and `extra`; added `fullAccess`, `rootDataVar`, `errorVariable`, and a `resolveDataPointer(pointer)` helper for resolving `$data` pointers at compile time. `functionName` now comes from the call context, and `addEvaluatedProperty(prop)` takes a raw property name. Breaking for authors of `code` keywords.

### Added
- Strict mode now type-checks keyword values (for example `minLength` must be a number), with `$data` references exempt.
- `strictTypes: "log"` mode warns on a missing `type` instead of failing compilation.
- `generateStandalone` accepts a custom function name via `generateStandalone(schema, { functionName }, config)`.

### Fixed
- Brought up to date with recent JSON Schema Test Suite changes across draft-06 through draft-2020-12.
- Fixed a range of bugs across `$data`, custom keywords in standalone generation, context leaks in the compiler, unevaluated resolution, and general validation.
- `unevaluatedItems` and `unevaluatedProperties` tracking no longer propagates into nested subschemas; it now stops at the correct child level.
- `removeAdditional` now behaves accordingly. check [docs](https://jet-validator-docs.vercel.app/configuration/data-modification#removeadditional)
- `default` no longer fails when the property is also `required`; defaults are now hoisted.
- JSON Pointer escaping for property keys containing `/` or `~` in schema paths, so `errorMessage` targeting resolves correctly.
- `generateStandalone` no longer reuses `validate0` for every call; generated names now increment.
- `getAddedKeywords()` returns the registered keywords instead of an empty array.
- `clearRegistries()` restores default formats instead of dropping them, and `clearSchemas()` clears the compilation cache.

### Improved
- Validation performance overall and when custom keywords are used.
- Standalone code generation when custom keywords are present in a schema.
- Error messages.


## [2.0.0] - 2026-07-04

Breaking release. Most changes correct flawed v1 behavior and affect little real-world code. See the [Upgrading to 2.0](https://jet-validator-docs.vercel.app/whats-new-2) guide for full migration details.

### Changed
- **Compilation now throws on invalid schemas.** When `validateSchema` is enabled, `compile` and `compileAsync` throw the schema-validation errors instead of returning a "failing validator". In v1, an invalid schema could return a function that reported `false` for all data, making a broken schema indistinguishable from invalid data. Compilation now stops loudly so the two can never be confused.

  ```typescript
  try {
    const validate = jetValidator.compile(invalidSchema);
  } catch (errors) {
    console.error(errors); // schema-validation errors array
  }
  ```

- **Error message resolution is unified across all keywords.** Every keyword now resolves a custom message through three levels in order — its own level, its parent level, then the root. In v1, boundary-creating keywords (`anyOf`, `then`, `else`, `prefixItems`, …) and several straying keywords refused to read a parent-level message, resolving only messages defined inside themselves or at the root. Messages defined inside a keyword or at the root behave identically to v1; a parent-level `errorMessage` that was silently ignored in v1 now activates.

- **Schema validation methods always return a result.** `validateSchemaSync` and `validateSchemaAsync` now return a `ValidationResult` and never throw, including when the requested meta-schema isn't loaded (they return a result with a descriptive error and a notFound flag). The async method's behavior was previously inconsistent with the sync one; the two are now identical.

- **`dependentRequired` error messages gained a third targeting level** — whole-keyword string, per-key string, and per-key-per-dependency — and now participate in parent-level resolution. Existing two-level configurations continue to work unchanged.

- **`strict` and `strictSchema` no longer block compilation of neutral keywords.** Keywords like `anyOf`, `allOf`, `oneOf`, `if`/`then`/`else`, `const`, and `enum` that don't require a `type` now compile correctly under `strict` and `strictSchema`, and strict rejections give clearer messages. (Also released as `1.1.0` on the v1 line.)

### Added
- **Legacy `id` accepted alongside `$id`.** The schema registry, compilation cache, and reference resolution now recognise a legacy `id` property in addition to `$id`, for backward compatibility with older JSON Schema drafts. Schemas using `$id` are unaffected.

### Removed
- **`strictSchema` option and `metaSchemaError` property.** Both existed only to support the old "return a failing validator instead of throwing" behavior, which is gone. Compilation now always throws on an invalid schema. Remove any `errors[].metaSchemaError` checks.

## [1.1.0] - 2026-07-04

### Fixed
- `strict` and `strictSchema` no longer block compilation of schemas built around neutral keywords that don't require a `type`. Keywords like `anyOf`, `allOf`, `oneOf`, `if`/`then`/`else`, `const`, and `enum` previously failed strict compilation because strict mode expected an explicit `type` that these keywords don't need. They now compile correctly under `strict` and `strictSchema`.

  Before (threw under `strict: true`):
```typescript
  const jetValidator = new JetValidator({ strict: true });

  // Rejected — strict wrongly demanded a `type`
  jetValidator.compile({
    anyOf: [{ type: "string" }, { type: "number" }],
  });
```

  After (compiles as expected):
```typescript
  const jetValidator = new JetValidator({ strict: true });

  jetValidator.compile({
    anyOf: [{ type: "string" }, { type: "number" }],
  });
```

### Changed
- Clearer error messages when `strict` is enabled. Strict rejections now state precisely what is missing or invalid, instead of a generic failure.

### Removed
- Generic type parameters in v1.0.9

## [1.0.9] - 2026-06-17

### Added
- Generic type parameters on custom keyword function signatures (`MacroFunction`, `CompileFunction`, `ValidateFunction`, `CodeFunction`). Each accepts up to three type arguments — `TValue` for the schema value, `TData` for the data being validated, and `TRootData` for the root data passed to the validator. All default to `unknown`, so existing code continues to work without changes.

  Before:
```typescript
  const apiValidation = (config, parentSchema, context) => {
    return async (data, rootData, dataPath) => {
      // config, data, rootData all `any` or `unknown`
    };
  };
```

  After:
```typescript
  type ApiConfig = { endpoint: string; method?: "GET" | "POST" };
  type UserData = { username: string; email: string };

  const apiValidation: CompileFunction<ApiConfig, string, UserData> = (config) => {
    return async (data, rootData, dataPath) => {
      // config: ApiConfig (fully typed with autocomplete)
      // data:   string
      // rootData: UserData (rootData.username is typed)
    };
  };
```

### Changed
- `ValidateDataContext` now generic on `TRootData`, propagating type information from the validate function signature into the data context object.
- `CompiledValidateFunction` now generic on `TData` and `TRootData`, so the validator returned from a `compile` keyword carries the same type information as the factory.

### Documentation
- Launched the official documentation site at https://jet-validator-docs.vercel.app
- Full Nextra v4 site with Pagefind search, covering all features across 13 pages.

[3.1.1]: https://github.com/official-jetio/validator/compare/v3.1.0...v3.1.1
[3.1.0]: https://github.com/official-jetio/validator/compare/v3.0.1...v3.1.0
[3.0.1]: https://github.com/official-jetio/validator/compare/v3.0.0...v3.0.1
[3.0.0]: https://github.com/official-jetio/validator/compare/v2.0.0...v3.0.0
[2.0.0]: https://github.com/official-jetio/validator/compare/v1.0.9...v2.0.0
[1.1.0]: https://github.com/official-jetio/validator/compare/v1.0.9...v1.1.0
[1.0.9]: https://github.com/official-jetio/validator/releases/tag/v1.0.9