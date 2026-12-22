# ONLYOFFICE Document Editor Plugin API Types

Autocompletion and API checks for ONLYOFFICE Docs plugins - in plain JavaScript as well as
TypeScript. Your editor learns the whole plugin API: `window.Asc.plugin`, every `executeMethod`
name with its arguments, editor events, and the `Api` object model inside `callCommand`, per
editor. A method that does not exist is underlined as you type instead of failing in the editor.

Also inside: a JSON schema for `config.json`, and a machine-readable API index for tools and AI
agents.

The official plugin API reference, guides and examples are at
[api.onlyoffice.com/docs/plugins/get-started](https://api.onlyoffice.com/docs/plugins/get-started/).

## Quick start for JavaScript plugins

No TypeScript needed: VS Code, Cursor and other editors that read `jsconfig.json` check plain
JavaScript against these types. In your plugin folder:

```bash
npm install --save-dev @onlyoffice/doceditor-plugin-types typescript
```

Add a `jsconfig.json` next to `config.json`. This one is for a Word plugin; use `/cell`, `/slide` or
`/pdf` for the other editors:

```json
{
  "compilerOptions": {
    "checkJs": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "types": ["@onlyoffice/doceditor-plugin-types", "@onlyoffice/doceditor-plugin-types/word"]
  },
  "include": ["scripts/**/*.js"]
}
```

Keep `module` and `moduleResolution`: a `jsconfig.json` defaults to `"classic"` resolution, which
cannot find a scoped package, and its default `skipLibCheck` hides that failure, so nothing gets
checked. Run the same check from the command line with `npx tsc -p jsconfig.json`.

To check `config.json` as you edit it, add this line at its top:

```json
"$schema": "https://raw.githubusercontent.com/ONLYOFFICE/doceditor-plugin-types/master/schemas/config.schema.json",
```

The plugin itself needs none of this at runtime: leave `node_modules` out of the plugin folder you
ship or submit. A plugin for several editors declares `Api` itself - see
[Plugins that support several editors](#plugins-that-support-several-editors).

## Installation

```bash
npm install @onlyoffice/doceditor-plugin-types
```

## Usage with TypeScript

Add the root package and the entry point for the editor your plugin supports to your `tsconfig.json`
(`/word`, `/cell`, `/slide`, or `/pdf`):

```json
{
  "compilerOptions": {
    "types": ["@onlyoffice/doceditor-plugin-types", "@onlyoffice/doceditor-plugin-types/word"]
  }
}
```

The editor entry point declares the matching global `Api` type inside `callCommand`; the root
package intentionally does not declare a cross-editor `Api` intersection, so only include one
editor's entry point per project. Alternatively, reference it directly in a file:
`/// <reference types="@onlyoffice/doceditor-plugin-types/word" />`. A plugin that supports several editors is
not stuck with one - see [Plugins that support several editors](#plugins-that-support-several-editors).

```typescript
// plugin.ts
window.Asc.plugin.init = function() {
    window.Asc.plugin.callCommand(function() {
        const doc = Api.GetDocument();
        const para = Api.CreateParagraph();
        para.AddText('Hello from plugin!');
        doc.InsertContent([para]);
    }, true);
};

window.Asc.plugin.button = function(id) {
    console.log('Button clicked:', id);
};

window.Asc.plugin.executeMethod("GetSelectedText", [], function (text) {
    console.log('Selected:', text);
});
```

Since sdkjs `v10.0.0.119` the editor's methods are also plain functions on a global `Editor`, typed
the same way and usually easier to read - arguments spread, result awaited:

```typescript
const text = await Editor.GetSelectedText();
await Editor.PasteHtml(`<b>${text}</b>`);

// A trailing function is still taken as a callback.
Editor.GetSelectedText((selected) => console.log(selected));
```

`Editor.RunMacro` is the exception: it is `callCommand`, not a renamed `executeMethod`, and it closes
that call's two traps. Arguments are serialized into the macro body, so data reaches it as parameters
instead of through `Asc.scope`, and a throw inside comes back as a rejected Promise:

```typescript
const lines = await Editor.RunMacro(function (prefix: string) {
    return Api.GetDocument().GetAllParagraphs().map((p) => prefix + p.GetText());
}, "> ");
```

Both the arguments and the return value have to survive the process boundary, and the types say so:
returning an `Api.*` object, or passing a function as an argument, is a compile error rather than an
`undefined` discovered at runtime.

## API Types

Every editor's API is generated into its own TypeScript namespace (`Word`, `Cell`, `Slide`, `Forms`,
`Pdf`), so same-named classes across editors never collide - any type from any editor is importable
regardless of which editor's entry point your `tsconfig.json` declares:

```typescript
import type { Word } from "@onlyoffice/doceditor-plugin-types/word";

window.Asc.plugin.callCommand(function() {
    const wordApi: Word.Api = Api;
    console.log(wordApi.GetDocument().GetAllParagraphs()[0].GetText());
});
```

`Cell`/`Slide`/`Pdf` follow the same pattern from `@onlyoffice/doceditor-plugin-types/cell`, `/slide`, `/pdf`.
`Api<T>` (from the root package) also resolves the entry-point class generically, e.g. `Api<"word">`
is `Word.Api`.

`window.Asc.plugin.executeMethod` is typed per editor, by method name and argument tuple
(`WordMethodArgs`/`CellMethodArgs`/`SlideMethodArgs`/`PdfMethodArgs`/`FormsMethodArgs`). One documented
trap: `GetMacros`/`SetMacros` (all editors) use a raw JSON **string** wire format - `JSON.parse`/
`JSON.stringify` it yourself.

`attachEditorEvent`/`detachEditorEvent` are typed the same way per editor
(`Word.EditorEventArgs`/...), and `attachEvent`/plugin-window-level events (`onContextMenuShow`,
`onWindowResize`, ...) are typed via `PluginEventMap` - an unknown event name in either case falls
back to a loose `unknown[]`/`unknown` overload rather than `any`.

```typescript
window.Asc.plugin.attachEditorEvent("onParagraphAdd", (data) => {
    console.log(data.InternalId); // data: { InternalId: string }
});
```

## config.json Schema

`schemas/config.schema.json` validates a plugin's `config.json`. Its shape is generated from this
package's own `PluginConfig`/`VariationConfig`/`ButtonConfig` types, so the two cannot drift apart.
It is deliberately stricter than the types in two places, because a config.json that is merely
accepted at runtime is not necessarily one worth publishing: `offered` is required, and exactly one
variation must carry `store`. Point your editor at it:

```json
{
  "$schema": "https://raw.githubusercontent.com/ONLYOFFICE/doceditor-plugin-types/master/schemas/config.schema.json",
  "name": "My Plugin"
}
```

or map your plugins' `config.json` files to it once in your editor's settings instead of adding the
field to each one (VS Code: `json.schemas`).

## Plugins that support several editors

`EditorsSupport` in `config.json` is a list, and a plugin that serves Word and Cell is ordinary. Only
one thing is affected: the global `Api` inside `callCommand`. Everything else - `Asc.plugin`,
`executeMethod`, events, buttons - comes from the root package and is editor-independent, so a
multi-editor project types it without any special arrangement.

Two entry points in one program collide on purpose (`TS2403`): `Api` and `Editor` cannot be two
types at once, and a silent `any` would leave every call through them unchecked. Pick whichever fits
the project.

**Declare the globals yourself, over the editors you support.** One program, no editor entry point,
a cast in each command body - which is where you already branch on the editor anyway. `Api<T>` and
`Editor<T>` both distribute, so the parameter is the same list as `EditorsSupport` in your
`config.json`:

```typescript
import type { Api as ApiOf, Editor as EditorOf, Word, Cell } from "@onlyoffice/doceditor-plugin-types";

declare global {
    var Api: ApiOf<"word" | "cell">;
    var Editor: EditorOf<"word" | "cell">;
}

// A method both editors have is callable directly; one only a single editor has is not.
const text = await Editor.GetSelectedText();

if (Asc.plugin.info.editorType === "word") {
    Asc.plugin.callCommand(function () {
        const api = Api as Word.Api;
        return api.GetDocument().GetAllParagraphs().map(p => p.GetText());
    });
}
```

Naming the editors rather than writing `Word.Api | Cell.Api` by hand is what keeps the list honest:
casting to an editor outside it - `Api as Pdf.Api` here - is a `TS2352` error rather than code that
compiles and fails wherever it runs.

The cast is not a loophole: members stay checked (`GetAllParagraphss` is still an error), and the
union has no discriminating field for TypeScript to narrow on by itself, so stating the editor is
what the type system needs from you.

**Or split the programs.** One `tsconfig` per editor, each with its own entry point and the command
bodies for that editor; a third for the shared runtime code that never touches `Api`. No casts, and
`Api` is the real type inside each body. This is what this repository does for its own tests.

One caveat either way: `executeMethod` is not narrowed per editor. All five editors' method names are
accepted whichever entry point you include, so a Cell-only name type-checks in a Word program.

## Modular entry points

The root package remains the compatibility entry point. The same runtime types are also available by
layer for smaller imports: `@onlyoffice/doceditor-plugin-types/plugin` (`AscPlugin`, events, buttons),
`/plugin/events`, `/plugin/buttons`, `/methods` (`WordMethodName`, `WordMethodArgs`,
`WordMethodReturn` and the other editors' counterparts), `/config`, `/services` - type-only
re-exports of the same declarations the root package uses, so existing root imports remain
compatible.

The root also declares the plugin globals (`window.Asc`, `Asc`); `/methods` and `/plugin` do not.
That is the pair to import on a page that embeds the editor and drives it through the Automation
API, where no `Asc` exists. `docEditor.createConnector()` is typed in
[`@onlyoffice/doceditor-types`](https://www.npmjs.com/package/@onlyoffice/doceditor-types) with plain
`string` names, so precise names come from a thin wrapper over it:

```ts
import type { Connector } from "@onlyoffice/doceditor-types";
import type { WordMethodName, WordMethodArgs, WordMethodReturn } from "@onlyoffice/doceditor-plugin-types/methods";
import type { PluginEventMap, PluginEventHandler } from "@onlyoffice/doceditor-plugin-types/plugin";

function executeMethod<N extends WordMethodName>(connector: Connector, name: N, args: WordMethodArgs[N],
                                                 callback?: (result: WordMethodReturn<N>) => void) {
  connector.executeMethod(name, args, callback);
}

function attachEvent<E extends keyof PluginEventMap>(connector: Connector, name: E, handler: PluginEventHandler<E>) {
  connector.attachEvent(name, handler);
}
```

## Without npm: one `.d.ts` per editor

Some tools want a single global-scope `.d.ts` as text rather than an installed package - a Monaco
editor's `addExtraLib()`, a browser playground, a sandbox that has no package manager. For those the
repository carries five flattened bundles, one per editor, with no `import`/`export` in them:

```text
https://raw.githubusercontent.com/ONLYOFFICE/doceditor-plugin-types/master/artifacts/ambient/<file>
```

| `<file>` | size |
| -------- | ---- |
| `onlyoffice-doceditor-plugin-types.word.ambient.d.ts` | 2.84 MB |
| `onlyoffice-doceditor-plugin-types.cell.ambient.d.ts` | 2.67 MB |
| `onlyoffice-doceditor-plugin-types.slide.ambient.d.ts` | 1.76 MB |
| `onlyoffice-doceditor-plugin-types.pdf.ambient.d.ts` | 1.76 MB |
| `onlyoffice-doceditor-plugin-types.forms.ambient.d.ts` | 0.61 MB |

Each is self-contained - `Asc`, `AscPlugin`, that editor's namespace and its global `Api`. Load
exactly one: all five declare the same globals with different types.

```javascript
const text = await fetch(url).then((r) => r.text());
monaco.languages.typescript.javascriptDefaults.addExtraLib(text, "onlyoffice.word.d.ts");
```

That is enough for `Api.` to complete inside a `callCommand` body and for
`Asc.plugin.executeMethod("` to offer that editor's method names - only that editor's, so a
Cell-only name is not suggested in a Word plugin. `forms` is the one exception with no global `Api`:
its methods go through `executeMethod`.

The same file also works as a checker with no project setup at all, which is useful in CI or a
sandbox:

```bash
tsc --noEmit --allowJs --checkJs --target ES2020 --lib es2020,dom \
    onlyoffice-doceditor-plugin-types.word.ambient.d.ts plugin.js
```

These bundles are **not** in the npm package - an npm consumer gets the modular sources instead, and
does not need a 2.5 MB blob. They are generated from the same sources as the published types and
regenerated with them, so they cannot drift.

## Versioning

This package's version tracks the ONLYOFFICE editor version its types were generated from, the same
way [`@onlyoffice/doceditor-types`](https://www.npmjs.com/package/@onlyoffice/doceditor-types) tracks
Docs Server:

| Package version | Editors (sdkjs) version |
| --------------- | ----------------------- |
| 10.0.0          | 10.0.0                  |
| 10.0.5          | 10.0.5                  |

Pick the package version matching the editors you target. Because the version identifies a product
release rather than the shape of the type surface, it is **not** semver over these declarations: a
new editor release can rename or retype an API in any version segment, so a type-level breaking
change can arrive in what looks like a patch. Pin exactly (`"@onlyoffice/doceditor-plugin-types": "10.0.5"`)
if that matters to you, and read the [changelog](CHANGELOG.md) before moving between editor
versions. Each release records the exact editor commit it was generated from; that record lives in
the [repository](https://github.com/ONLYOFFICE/doceditor-plugin-types), not in the published package.

## For AI agents

[AGENTS.md](AGENTS.md) is the guide: the runtime's three channels and what confuses them, how to
look a member up without guessing, how to check plugin code you wrote against a compiler, and which
321 members need a paid edition. It ships inside the npm package, so an installed copy has it at
`node_modules/@onlyoffice/doceditor-plugin-types/AGENTS.md`.

What it points to for looking a member up lives in this repository rather than the package:
`artifacts/api/`, the same API surface as JSON - signature, description, `since`, a verified docs
link, and `requires` where a paid edition is needed - split into a tree so no single read is large.
Fetch it from
`https://raw.githubusercontent.com/ONLYOFFICE/doceditor-plugin-types/master/artifacts/api/<path>`, starting at
`index.json`, which carries a link back to the guide - as does each editor's index and
`runtime.json`, so whichever of them you start from says where the instructions are.

For type-checking the code an agent just wrote, the per-editor bundles above are the short path:
one file, one `tsc` command, no install.

## Contributing / how the types are generated

Almost nothing here is written by hand - the editor types are generated from the ONLYOFFICE editor
sources.
[CONTRIBUTING.md](https://github.com/ONLYOFFICE/doceditor-plugin-types/blob/master/CONTRIBUTING.md)
covers what is generated and from what, what each check guards, how to read the machine-readable
index, and the project layout. It lives in the repository rather than the package, so the link is
absolute - the other three (`CHANGELOG.md`, `AGENTS.md`, `LICENSE`) ship beside this file and stay
relative.

## License

[Apache-2.0](LICENSE), Copyright 2026 Ascensio System SIA - these declarations can be consumed by
plugins under any license. Note that this covers the type declarations only; the ONLYOFFICE editors
themselves (`sdkjs`, from whose JSDoc these types are generated) remain under AGPL-3.0-or-later.
