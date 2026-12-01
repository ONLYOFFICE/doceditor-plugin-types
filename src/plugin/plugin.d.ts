// The plugin runtime itself: Asc (the window.Asc entry point), AscPlugin (window.Asc.plugin),
// PluginWindow, PluginScope, and PluginInfo. This is the hub module - it cross-imports the
// per-editor namespaces/method types, theme, config, events, and buttons to assemble AscPlugin's
// executeMethod/attachEditorEvent overloads and Asc's button constructors.

import type { Word } from "../generated/word";
import type { Cell } from "../generated/cell";
import type { Slide } from "../generated/slide";
import type { Forms } from "../generated/forms";
import type { Pdf } from "../generated/pdf";

import type { WordMethodName, WordMethodArgs, WordMethodReturn } from "../generated/word-methods";
import type { CellMethodName, CellMethodArgs, CellMethodReturn } from "../generated/cell-methods";
import type { SlideMethodName, SlideMethodArgs, SlideMethodReturn } from "../generated/slide-methods";
import type { PdfMethodName, PdfMethodArgs, PdfMethodReturn } from "../generated/pdf-methods";
import type { FormsMethodName, FormsMethodArgs, FormsMethodReturn } from "../generated/forms-methods";

import type {
    UndocumentedMethodArgs, UndocumentedMethodName, UndocumentedMethodReturn,
} from "./undocumented";
import type { AscTheme } from "../theme";
import type { EditorType, VariationConfig } from "../config/plugin-config";
import type {
    PluginEventMap,
    PluginEventCallback,
    PluginEventHandler,
    PluginEditorEventName,
    PluginEditorEventCallback,
} from "./events";
import type {
    CustomMenuClickCallback,
    ButtonBase,
    ButtonContextMenu,
    ButtonToolbar,
    ButtonContentControl,
    ButtonWindowHeader,
    Buttons,
} from "./buttons";

/**
 * Rejects anything a `callCommand` result can't survive.
 *
 * The command body is serialized with `Function.prototype.toString()` and re-run inside the
 * editor's own process, so its return value has to cross a process boundary. The editor filters it
 * through `Asc.checkReturnCommand`, which walks the value up to 10 levels deep and replaces
 * anything carrying methods - an `ApiParagraph`, an `ApiDocument`, any other `Api.*` object - with
 * `undefined`. Mapping function-valued properties to `never` turns that silent data loss into a
 * compile error, while plain data (object literals, interfaces, arrays, unions, nested
 * combinations) passes through untouched.
 */
type CommandSerializable<T> =
    T extends Function ? never :
    T extends object ? { [K in keyof T]: CommandSerializable<T[K]> } :
    T;

/** An item of the input helper list. */
interface InputHelperItem {
    /**
     * The item index. Optional when setting items - the runtime assigns the array position as the
     * id for any item that omits it - and always present on items read back via `getItems`.
     */
    id?: string;
    /** The item text. */
    text: string;
}

/**
 * A window that appears and disappears as the user types, positioned against the cursor. Obtained
 * from `Asc.plugin.getInputHelper()` after `Asc.plugin.createInputHelper()`.
 */
interface InputHelper {
    /** Creates the input helper window. */
    createWindow(): void;
    /** Returns all items currently in the input helper. */
    getItems(): InputHelperItem[];
    /** Sets the items shown in the input helper. */
    setItems(items: InputHelperItem[]): void;
    /** Shows the input helper at the given size, optionally capturing the keyboard. */
    show(width: number, height: number, isCaptureKeyboard?: boolean): void;
    /** Hides the input helper. */
    unShow(): void;
    /**
     * Returns the scrollable size of the input helper window.
     *
     * Keyed `w`/`h`, not `width`/`height`: sdkjs's own JSDoc declares this `@returns {number}` and
     * describes it as "width and height", but the implementation returns `{ w, h }` - the shape
     * here follows the implementation.
     */
    getScrollSizes(): { w: number; h: number };
}

interface PluginScope {
    [key: string]: any;
    /**
     * Only present on the initial `Asc.scope` the runtime bootstraps (`plugins.dev.js` sets it once
     * at startup as a convenience for plugin authors - the runtime itself never calls it). Plugins
     * routinely replace `Asc.scope` wholesale with a plain data payload before `callCommand`
     * (`window.Asc.scope = { foo: 1 }`) so that data is readable inside the sandboxed callback -
     * that payload has no reason to carry `prototype.clear`, so it must stay optional here.
     */
    prototype?: {
        clear(): void;
    };
}

interface Asc {
    plugin: AscPlugin;
    scope: PluginScope;
    PluginWindow: new () => PluginWindow;
    ButtonContextMenu: new (parent?: ButtonBase | null, id?: string) => ButtonContextMenu;
    ButtonToolbar: new (parent?: ButtonBase | null, id?: string) => ButtonToolbar;
    ButtonContentControl: new (parent?: ButtonBase | null, id?: string) => ButtonContentControl;
    ButtonWindowHeader: new (parent?: ButtonBase | null, id?: string) => ButtonWindowHeader;
    Buttons: Buttons;
}

interface AscPlugin {
    /** Plugin GUID from config.json. */
    guid?: string;
    /** Window identifier assigned when the plugin is opened in a separate window. */
    windowID?: string;
    /** Handler for context-menu item clicks registered with attachContextMenuClickEvent. */
    event_onContextMenuClick?: (id?: string) => void;
    /** Handler for toolbar-menu item clicks registered with attachToolbarMenuClickEvent. */
    event_onToolbarMenuClick?: (id?: string) => void;
    /** Handler for window-header item clicks registered with attachWindowHeaderMenuClickEvent. */
    event_onWindowHeaderMenuClick?: (id?: string) => void;
    /**
     * Per-editor overloads (typed from each editor's own plugin-events.js) come first so a known
     * event name gets its real payload type; the events shared by all editors
     * (common/base-plugin-events.js - onChangeToolbarDisableReasons, onFloatActionButtonClick, ...) are
     * typed from `PluginEventMap`, the same map `attachEvent` uses, since both receive the same
     * editor `onEvent` message; the final overload is a loose fallback for events not modeled yet.
     */
    attachEditorEvent: (<T extends Word.EditorEventName>(eventName: T, callback: (...args: Word.EditorEventArgs[T]) => void) => void) &
        (<T extends Cell.EditorEventName>(eventName: T, callback: (...args: Cell.EditorEventArgs[T]) => void) => void) &
        (<T extends Slide.EditorEventName>(eventName: T, callback: (...args: Slide.EditorEventArgs[T]) => void) => void) &
        (<T extends Forms.EditorEventName>(eventName: T, callback: (...args: Forms.EditorEventArgs[T]) => void) => void) &
        (<T extends Pdf.EditorEventName>(eventName: T, callback: (...args: Pdf.EditorEventArgs[T]) => void) => void) &
        (<T extends keyof PluginEventMap>(eventName: T, callback: (...args: PluginEventMap[T]) => void) => void) &
        ((eventName: PluginEditorEventName, callback: PluginEditorEventCallback) => void);
    attachContextMenuClickEvent: (id: string, callback: CustomMenuClickCallback) => void;
    attachEvent: (<T extends keyof PluginEventMap>(eventName: T, callback: (...args: PluginEventMap[T]) => void) => void) &
        ((eventName: string, callback: (...args: unknown[]) => void) => void);
    attachToolbarMenuClickEvent: (id: string, callback: CustomMenuClickCallback) => void;
    attachWindowHeaderMenuClickEvent: (id: string, callback: CustomMenuClickCallback) => void;
    /**
     * Called for the plugin's buttons and for closes. `id` is the position of a button from the
     * variation's `buttons` (`0`, `1`, ...) or `-1` for a close, with `windowId` set for a close:
     *
     * - closing the plugin's panel calls `button(-1, windowId)`, and the panel stays open until the
     *   plugin closes itself with `executeCommand("close", "")`;
     * - closing a window the plugin opened with `Asc.PluginWindow` calls `button(-1, windowId)` with
     *   that window's id - close that window, not the plugin;
     * - closing the plugin's own modal window does not call it from 9.5.0: the runtime closes the
     *   plugin. Earlier versions call `button(-1)`.
     *
     * Without a `button` handler, any button or close closes the plugin.
     */
    button: (id: number, windowId?: string) => void;
    /**
     * Runs `command` inside the editor's process, where the global `Api` is the entry point.
     *
     * The function is serialized with `Function.prototype.toString()`, so it is **not a closure**:
     * nothing from the surrounding scope is visible inside it. Pass data in through
     * `Asc.scope` (JSON-serialized into the command's context and readable there as `Asc.scope` or
     * the bare `scope`) rather than by capturing variables.
     *
     * `command`'s return value is delivered to `callback`. It must be plain data - see
     * {@link CommandSerializable}; returning an `Api.*` object yields `undefined` at runtime and is
     * rejected here at compile time.
     *
     * @param isClose - Close the plugin window once the command has run.
     * @param isCalc - Recalculate the document afterwards (default `true`; pass `false` only when
     * the edits certainly cannot affect recalculation).
     */
    callCommand: <T>(
        command: () => T & CommandSerializable<T>,
        isClose?: boolean,
        isCalc?: boolean,
        callback?: (value: T) => void,
    ) => void;
    /**
     * Promise-returning {@link AscPlugin.callCommand}, available when the host supports async
     * functions. Always runs with `isClose: false` and `isCalc: true`; use `callCommand` directly
     * when you need either of those to differ.
     */
    callCommandAsync: <T>(command: () => T & CommandSerializable<T>) => Promise<T>;
    /** Promise-returning {@link AscPlugin.executeMethod}, typed per editor the same way. */
    callMethodAsync: (<T extends WordMethodName>(methodName: T, args?: WordMethodArgs[T]) => Promise<WordMethodReturn<T>>) &
        (<T extends CellMethodName>(methodName: T, args?: CellMethodArgs[T]) => Promise<CellMethodReturn<T>>) &
        (<T extends SlideMethodName>(methodName: T, args?: SlideMethodArgs[T]) => Promise<SlideMethodReturn<T>>) &
        (<T extends PdfMethodName>(methodName: T, args?: PdfMethodArgs[T]) => Promise<PdfMethodReturn<T>>) &
        (<T extends FormsMethodName>(methodName: T, args?: FormsMethodArgs[T]) => Promise<FormsMethodReturn<T>>);
    /**
     * Fetches a remotely located script and executes it as a command, the same way
     * {@link AscPlugin.callCommand} executes an inline function. The callback receives the fetched
     * source text, not the command's return value.
     */
    callModule: (url: string, callback?: (response: string) => void, isClose?: boolean) => void;
    /** Fetches a remotely located text resource without executing it. */
    loadModule: (url: string, callback?: (response: string) => void) => void;
    /** Creates the {@link InputHelper} - a window that tracks the cursor as the user types. */
    createInputHelper: () => void;
    /** Returns the {@link InputHelper} created by {@link AscPlugin.createInputHelper}. */
    getInputHelper: () => InputHelper;
    /** Called when the user picks an item from the input helper. */
    inputHelper_onSelectItem?: (item: InputHelperItem) => void;
    /**
     * Fallback for a {@link AscPlugin.callCommand} result when that call was made without its own
     * `callback` argument.
     */
    onCommandCallback?: (returnValue: unknown) => void;
    /**
     * Fallback for an {@link AscPlugin.executeMethod} result when that call was made without its
     * own `callback` argument.
     */
    onMethodReturn?: (returnValue: unknown) => void;
    /**
     * Called after the host replaces {@link PluginInfo.options} via an `updateOptions` message. It
     * takes no arguments - read the new value from `Asc.plugin.info.options`, which is already
     * updated by the time this runs.
     */
    onUpdateOptions?: () => void;
    /** Called when the editor integrator sends the plugin a message. */
    onExternalPluginMessage?: (data: { type: string; [key: string]: unknown }) => void;
    detachEditorEvent: (<T extends Word.EditorEventName>(eventName: T) => void) &
        (<T extends Cell.EditorEventName>(eventName: T) => void) &
        (<T extends Slide.EditorEventName>(eventName: T) => void) &
        (<T extends Forms.EditorEventName>(eventName: T) => void) &
        (<T extends Pdf.EditorEventName>(eventName: T) => void) &
        ((eventName: PluginEditorEventName) => void);
    detachEvent: (<T extends keyof PluginEventMap>(eventName: T) => void) &
        ((eventName: string) => void);
    event_onContextMenuShow?: PluginEventHandler<"onContextMenuShow">;
    event_onWindowResize?: PluginEventHandler<"onWindowResize">;
    event_onInputHelperInput?: PluginEventHandler<"onInputHelperInput">;
    event_onInputHelperClear?: PluginEventHandler<"onInputHelperClear">;
    event_onClickBack?: PluginEventHandler<"onClickBack">;
    event_onDocumentContentReady?: PluginEventHandler<"onDocumentContentReady">;
    event_onTargetPositionChanged?: PluginEventHandler<"onTargetPositionChanged">;
    event_onClick?: PluginEventHandler<"onClick">;
    event_onKeyDown?: PluginEventHandler<"onKeyDown">;
    event_onChangeRestrictions?: PluginEventHandler<"onChangeRestrictions">;
    onDestroy?: () => void;
    onEvent: (eventName: string, payload?: unknown) => void;
    /**
     * The first alternative covers the `@undocumented` methods - real and callable, outside
     * ONLYOFFICE's published surface and its compatibility promise. See `./undocumented` for what
     * each one does and why it is declared by hand; the same map types them on the global
     * `Editor`, so the two channels cannot drift apart. The rest is one alternative per editor.
     *
     * The whole chain has to start on this line: the ambient-bundle builder recognizes an
     * overload chain by `name: (signature) &` and prunes the four foreign editors out of it
     * (`pruneEditorOverloads`), and it stops recognizing the chain if the first signature is
     * moved onto a line of its own.
     */
    executeMethod: (<T extends UndocumentedMethodName>(methodName: T, args?: UndocumentedMethodArgs[T], callback?: (result: UndocumentedMethodReturn<T>) => void) => void) &
        (<T extends WordMethodName>(methodName: T, args?: WordMethodArgs[T], callback?: (result: WordMethodReturn<T>) => void) => void) &
        (<T extends CellMethodName>(methodName: T, args?: CellMethodArgs[T], callback?: (result: CellMethodReturn<T>) => void) => void) &
        (<T extends SlideMethodName>(methodName: T, args?: SlideMethodArgs[T], callback?: (result: SlideMethodReturn<T>) => void) => void) &
        (<T extends PdfMethodName>(methodName: T, args?: PdfMethodArgs[T], callback?: (result: PdfMethodReturn<T>) => void) => void) &
        (<T extends FormsMethodName>(methodName: T, args?: FormsMethodArgs[T], callback?: (result: FormsMethodReturn<T>) => void) => void);
    executeCommand: ExecuteCommandCallback;
    info: PluginInfo;
    /**
     * Called when the plugin is launched. The argument is the launch data the variation asked for
     * through `initDataType` - the selected text for `"text"`, HTML for `"html"`, and so on, empty
     * for `"none"`. The runtime passes `Asc.plugin.info.data`, so the same value is readable there.
     *
     * An implementation that ignores it may take no parameters at all.
     */
    init: (data: string) => void;
    /**
     * Called when the mouse button is released anywhere in the editor outside the plugin iframe -
     * including the plugin window's own header and border, which belong to the editor page. It
     * carries no position or target.
     *
     * Assign it directly: the host sends it as a message of its own, not through `onEvent`, so
     * `attachEvent("onExternalMouseUp", ...)` and an `event_onExternalMouseUp` slot never run.
     */
    onExternalMouseUp?: () => void;
    /**
     * Called with `true` when the editor starts forwarding mouse events to the plugin and with
     * `false` when it stops. The editor does this while the user drags or resizes the plugin
     * window or resizes the plugin panel, so the `true`/`false` pair brackets that gesture - the
     * `onExternalMouseUp` that ends it arrives in between or right after.
     *
     * Assign it directly: the host sends it as a message of its own, not through `onEvent`, so
     * `attachEvent("onEnableMouseEvent", ...)` and an `event_onEnableMouseEvent` slot never run.
     *
     * The runtime installs a handler of its own right before calling {@link AscPlugin.init} - it
     * turns pointer events off on the plugin page's first `<iframe>` for the duration of the
     * gesture - and that replaces any handler assigned earlier. Assign yours inside `init` and
     * call the one you replace:
     *
     * ```js
     * window.Asc.plugin.init = function () {
     *     const base = window.Asc.plugin.onEnableMouseEvent;
     *     window.Asc.plugin.onEnableMouseEvent = function (isEnabled) {
     *         if (base) base.call(this, isEnabled);
     *         // ...
     *     };
     * };
     * ```
     */
    onEnableMouseEvent?: (isEnabled: boolean) => void;
    onThemeChanged: (theme: AscTheme) => void;
    onThemeChangedBase: (theme: AscTheme) => void;
    onTranslate(): void;
    resizeWindow: (width: number, height: number, minWidth?: number, minHeight?: number, maxWidth?: number, maxHeight?: number) => void;
    sendEvent: (eventName: string, eventData?: unknown) => void;
    sendToPlugin(message: string, payload?: unknown): void;
    theme: AscTheme;
    tr: (key: string) => string;
    /** Set to `true` after `tr` is first initialized */
    tr_init?: boolean;
    /** Translation map for the current language, populated by `pluginInitTranslateManager` */
    translateManager?: Record<string, string>;
    trigger: (eventName: string, eventData?: unknown) => void;
    version: string;
}

interface PluginWindow {
    id: string;
    show: (variation: VariationConfig) => void;
    close: () => void;
    /**
     * Brings the window forward, and focuses it when `isFocus` is set.
     */
    activate: (isFocus?: boolean) => void;
    /**
     * Subscribes to what the window's own page sends with `Asc.plugin.sendToPlugin(eventName,
     * data)`. The payload is whatever that page sent, so the plugin names its type: `T` is the
     * caller's statement of the protocol between its two pages, not something the runtime checks.
     */
    attachEvent: <T = unknown>(eventName: string, callback: (data: T) => void) => void;
    detachEvent: (eventName: string) => void;
    command: (methodName: string, payload?: unknown) => void;
}

interface ExecuteCommandCallback {
    (command: string, value?: unknown, callback?: () => void): void;
}

interface PluginInfo {
    editorType: EditorType;
    editorSubType?: 'pdf' | string;
    /**
     * What the editor sent the plugin at launch, shaped by the variation's `initDataType`: the
     * selected text for `"text"`, HTML for `"html"`, and so on. The same value `init` receives as
     * its argument, which is the usual way to read it.
     */
    data?: string;
    /**
     * Replaced wholesale whenever the host sends `updateOptions`, just before
     * {@link AscPlugin.onUpdateOptions} fires. The payload is whatever that host chose to send, so
     * it carries no shape the editor guarantees.
     */
    options?: unknown;
    /**
     * Set by the runtime around a command issued from a plugin window, and read by the editor to
     * decide whether to recalculate after it. Not something a plugin assigns.
     */
    recalculate?: boolean;
    /**
     * Set when the plugin is opened on an OLE object it owns (`initDataType: "ole"`), e.g. by a
     * double click: the object's internal id, to pass back when editing that object
     * (`EditOleObject`). `data` then holds the object's own data string. Written by sdkjs's
     * `COleObject.convertDataObjectToPluginData`, as are the four sizes below.
     */
    objectId?: string;
    /** With `objectId`: the object's width in millimetres. */
    width?: number;
    /** With `objectId`: the object's height in millimetres. */
    height?: number;
    /** With `objectId`: the object's width in pixels, as last drawn by the plugin. */
    widthPix?: number;
    /** With `objectId`: the object's height in pixels, as last drawn by the plugin. */
    heightPix?: number;
    documentCallbackUrl: string;
    documentId: string;
    documentTitle: string;
    guid: string;
    isEmbedMode: boolean;
    isMobileMode: boolean;
    isViewMode: boolean;
    jwt: string;
    lang: string;
    mmToPx: number;
    /**
     * What the editor currently forbids, as a bit mask (sdkjs calls the type `EditorRestrictions`):
     *
     * - `0x00` - nothing restricted;
     * - `0x01` - only form fields may be edited;
     * - `0x02` - only comments and range-permission regions may be edited;
     * - `0x04` - the document is signed and cannot be changed;
     * - `0x80` - editing is not allowed at all.
     * Not the same question as {@link PluginInfo.isViewMode}: a document can be restricted to forms
     * or comments while still being editable, and a PDF reports view mode regardless.
     */
    restrictions: number;
    theme: AscTheme;
    userId: string;
    userName: string;
}

export type {
    PluginScope,
    Asc,
    AscPlugin,
    PluginWindow,
    ExecuteCommandCallback,
    PluginInfo,
    CommandSerializable,
    InputHelper,
    InputHelperItem,
};
