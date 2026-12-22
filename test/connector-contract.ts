// The names a caller needs to type the Automation API's `Connector` precisely.
//
// `Connector` (`docEditor.createConnector()`) belongs to DocsAPI, not to this package, and is typed
// in @onlyoffice/doceditor-types. But it is not a separate API: its `executeMethod`, `callCommand`
// and `attachEvent` take exactly the same names, arguments and payloads a plugin uses.
//
// doceditor-types declares those three loosely - `executeMethod(name: string, args?: any[] | null,
// callback?: (returnValue: any) => void)`, `attachEvent(name: string, callback: (...args: any[]) =>
// void)` - with no type parameters to fill in. A project that wants real names and payloads writes
// a thin wrapper that takes this package's types and passes the call through; `executeMethod` and
// `attachEvent` at the bottom of this file are that wrapper, compiled against a local stand-in for
// the connector's signatures.
//
// The connector's menu items are not on this list. Unlike a plugin's, they carry an `onClick`
// callback and no required `guid`, and doceditor-types declares them itself
// (`ConnectorContextMenuItem`, `ConnectorToolbarMenuMainItem`, ...).
//
// A hard dependency was considered and rejected: `doceditor-types` has none at all, and the two
// packages do not move together - its versions follow Docs Server, this package's follow the
// editors - so pinning them to a shared version would break on the first release that differs.
// Copying the surface across instead is worse still: two hand-maintained copies of `WordMethodArgs`
// drift the moment sdkjs adds a method.
//
// A connector project imports from `/methods` and `/plugin`, not from the package root: the root
// also declares the plugin globals, and on the page that embeds the editor there is no
// `window.Asc`. This file is compiled as its own program (tsconfig.test.connector.json) with nothing
// but those two entries, so it also pins that neither brings a global along.
//
// So the contract is one-directional and this file guards it: every name below must stay exported
// from those entries, the wrapper must keep compiling, and the globals must stay out, or `npm test`
// fails.
//
// Compiled with --noEmit only, and `test/` is not in package.json's `files`, so nothing here ships.

import type { EditorType } from "../src/config";
import type {
    // executeMethod, per editor.
    WordMethodName, WordMethodArgs, WordMethodReturn,
    CellMethodName, CellMethodArgs, CellMethodReturn,
    SlideMethodName, SlideMethodArgs, SlideMethodReturn,
    PdfMethodName, PdfMethodArgs, PdfMethodReturn,
    FormsMethodName, FormsMethodArgs, FormsMethodReturn,
} from "../src/methods";
import type {
    // attachEvent/detachEvent.
    PluginEventMap, PluginEventName, PluginEventHandler,
    // callCommand's serializability constraint - the connector runs the same isolated context, so
    // the same restriction on what a command may return applies.
    CommandSerializable,
} from "../src/plugin";

// Referencing each name is what makes the import a real dependency: an unused type import is
// erased, so the check would pass even after an export disappeared.
type _ExecuteMethod = [
    WordMethodName, WordMethodArgs, WordMethodReturn<"GetVersion">,
    CellMethodName, CellMethodArgs, CellMethodReturn<"GetVersion">,
    SlideMethodName, SlideMethodArgs, SlideMethodReturn<"GetVersion">,
    PdfMethodName, PdfMethodArgs, PdfMethodReturn<"GetVersion">,
    FormsMethodName, FormsMethodArgs, FormsMethodReturn<"GetVersion">,
];

type _Events = [PluginEventMap, PluginEventName, PluginEventHandler<"onClick">];

type _Commands = CommandSerializable<{ pages: number }>;

type _Editors = EditorType;

export type { _ExecuteMethod, _Events, _Commands, _Editors };

// The wrapper a connector project writes. `ConnectorCalls` stands in for doceditor-types'
// `Connector` - only the two signatures the wrapper passes through, as that package declares them.
interface ConnectorCalls {
    executeMethod(name: string, args?: any[] | null, callback?: (returnValue: any) => void): void;
    attachEvent(name: string, callback: (...args: any[]) => void): void;
}

function executeMethod<N extends WordMethodName>(
    connector: ConnectorCalls, name: N, args: WordMethodArgs[N], callback?: (result: WordMethodReturn<N>) => void,
): void {
    connector.executeMethod(name, args, callback);
}

function attachEvent<E extends keyof PluginEventMap>(connector: ConnectorCalls, name: E, handler: PluginEventHandler<E>): void {
    connector.attachEvent(name, handler);
}

declare const connector: ConnectorCalls;

executeMethod(connector, "GetCurrentWord", ["entirely"], (word) => {
    const text: string = word;
    void text;
});
attachEvent(connector, "onReviewOutlineUpdate", (updates) => {
    for (const update of updates) void update.Type;
});
// @ts-expect-error not an executeMethod name
executeMethod(connector, "GetCurentWord", []);
// @ts-expect-error GetCurrentWord takes a TextPartType
executeMethod(connector, "GetCurrentWord", [42]);
// @ts-expect-error onReviewOutlineUpdate passes an array of updates
attachEvent(connector, "onReviewOutlineUpdate", (updates: string) => void updates);

// The plugin globals stay out of a connector project.
// @ts-expect-error window.Asc exists only inside a plugin
void window.Asc;
// @ts-expect-error Asc exists only inside a plugin
void Asc;
