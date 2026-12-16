// Plugin-window-level events (Asc.plugin.attachEvent/onContextMenuShow/onWindowResize/...) - a
// distinct registry from the per-editor content events (paragraph/page changes) declared in
// ./plugin.d.ts alongside attachEditorEvent/detachEditorEvent.

// A handful of Word-only events reuse ContentControl/comment/TextAnnotation/TextAnnotationRange -
// the same shapes `executeMethod`'s Word surface already models (with real-example-verified
// optionality) - rather than duplicating them by hand and letting the copies drift.
import type { ContentControl, comment, TextAnnotation, TextAnnotationRange, ReviewOutlineUpdate } from "../generated/word-methods";
import type { ToolbarDisableReason } from "../config/plugin-config";

/** What `onContextMenuShow` reports - sdkjs's `CPluginCtxMenuInfo`. */
interface ContextMenuShowEvent {
    /**
     * What the menu was opened on (sdkjs `Asc.c_oPluginContextMenuTypes`): `"Target"` - the cursor
     * with nothing selected, `"Selection"` - selected text, `"Image"`, `"Shape"`, `"OleObject"`, or
     * `"None"`.
     */
    type: 'None' | 'Target' | 'Selection' | 'Image' | 'Shape' | 'OleObject' | (string & {});
    /**
     * With `type: "OleObject"`: the guid of the plugin the OLE object belongs to, so a plugin can
     * offer its own entries only on its own objects (`options.guid === Asc.plugin.info.guid`).
     */
    guid?: string;
    /** Word only. Set when the cursor is in a header that is being edited. */
    header?: true;
    /** Word only. Set when the cursor is in a footer that is being edited. */
    footer?: true;
    /** Word only. Set when the menu was opened over the header area of the page. */
    headerArea?: true;
    /** Word only. Set when the menu was opened over the footer area of the page. */
    footerArea?: true;
}

/** Event arguments are tuples so events with no payload can be represented as `[]`. */
type PluginEventMap = {
    onContextMenuShow: [event: ContextMenuShowEvent];
    /** Payload is not documented consistently across editor versions. */
    onWindowResize: [event: unknown];
    /** Payload is not documented consistently across editor versions. */
    onInputHelperInput: [event: unknown];
    onInputHelperClear: [];
    onClickBack: [];
    onDocumentContentReady: [];
    onTargetPositionChanged: [];
    /** `isSelectionUse` - defines if the selection is used or not. */
    onClick: [isSelectionUse: boolean];
    /** Payload shape is not documented consistently across editor versions. */
    onKeyDown: [event: unknown];
    /** `value` - the restrictions value. */
    onChangeRestrictions: [value: number];
    /** `id` - the ID of the floating action button that was clicked. Since editor 10.0.0. */
    onFloatActionButtonClick: [id: string];
    /**
     * Fired when the list of reasons for disabling the editor toolbar changes, for example
     * `["reconnect"]` while the connection is lost. An empty array means that the toolbar is not
     * disabled. Pair it with `ignoreDisabledToolbar` to decide the state of a toolbar button.
     * @since 10.0.3
     */
    onChangeToolbarDisableReasons: [reasons: ToolbarDisableReason[]];

    // Word only (per sdkjs/word/plugin-events.js's own `@typeofeditors ["CDE"]`) - firing an
    // attachEvent for one of these outside Word is not documented and won't happen in practice.
    /** Word only. Fired when a comment is added via `AddComment`. */
    onAddComment: [comment: comment];
    /** Word only. Fired when a comment is changed via `ChangeComment`. */
    onChangeCommentData: [comment: comment];
    /** Word only. Fired when the current page changes. `index` is the newly activated page. */
    onChangeCurrentPage: [index: number];
    /** Word only. Fired when a comment is removed via `RemoveComments`. */
    onRemoveComment: [comment: comment];
    /** Word only. Fired when the user clicks the "Complete & Submit" button on a form. */
    onSubmitForm: [];
    /** Word only. Fired when a content control receives focus. */
    onFocusContentControl: [control: ContentControl];
    /** Word only. Fired when a content control loses focus. */
    onBlurContentControl: [control: ContentControl];
    /** Word only. Fired when a content control changes. */
    onChangeContentControl: [control: ContentControl];
    /** Word only. Fired with the IDs of content control(s) that lost focus tracking in the document. */
    onHideContentControlTrack: [ids: string[]];
    /** Word only. Fired with the IDs of content control(s) that gained focus tracking in the document. */
    onShowContentControlTrack: [ids: string[]];
    /** Word only. Fired when one or more OLE objects are inserted into the document. */
    onInsertOleObjects: [data: object[]];
    /**
     * Word only. Fired when the common list of review changes and comments is updated - the
     * paragraphs and tables that contain them, in document order. Apply the updates in the order
     * given. Each subscription is answered at once with the whole current list: a `"Clear"` update
     * followed by `"Add"` updates. A review change item's `Id` is what `AcceptReviewChange`,
     * `RejectReviewChange` and `MoveToReviewChange` take; it stays valid until the next update of
     * its element.
     * @since 10.0.5
     */
    onReviewOutlineUpdate: [updates: ReviewOutlineUpdate[]];
    // The four annotation events below are declared in sdkjs (word/plugin-events.js), but nothing
    // there ever fires them: the only code that dispatches them is the annotation engine, which a
    // Community Edition build does not have. Attaching a handler succeeds and it is simply never
    // called - so the licence has to be stated here, where a plugin author reads it, rather than
    // discovered by debugging a handler that never runs. `npm run check-plugin-events` fails if this
    // marking drifts from the sources.

    /**
     * Word only. Fired when a text annotation (e.g. a grammar/spellcheck range) loses focus.
     *
     * @requires ONLYOFFICE Docs Developer Edition. Annotations are not present in other
     *   builds, where this event is never fired.
     * @since 9.2.0
     */
    onBlurAnnotation: [annotation: TextAnnotation];
    /**
     * Word only. Fired when a text annotation receives focus.
     *
     * @requires ONLYOFFICE Docs Developer Edition. Annotations are not present in other
     *   builds, where this event is never fired.
     * @since 9.2.0
     */
    onFocusAnnotation: [annotation: TextAnnotation];
    /**
     * Word only. Fired when the user clicks a text annotation.
     *
     * @requires ONLYOFFICE Docs Developer Edition. Annotations are not present in other
     *   builds, where this event is never fired.
     * @since 9.2.0
     */
    onClickAnnotation: [annotation: TextAnnotation];
    /**
     * Word only. Fired when a paragraph's text is updated in the document.
     *
     * @requires ONLYOFFICE Docs Developer Edition. Dispatched only by the annotation
     *   engine, which other builds do not have, so this event is never fired there.
     * @since 9.2.0
     */
    onParagraphText: [data: { paragraphId: string; recalcId: string; text: string; annotations: TextAnnotationRange[] }];

    // Cell only.
    /** Cell only. Fired when the current worksheet changes. `index` is the newly activated sheet. */
    onChangeCurrentSheet: [index: number];

    // Slide only.
    /** Slide only. Fired when the current slide changes. `index` is the newly activated slide. */
    onChangeCurrentSlide: [index: number];
    /** Slide only. Fired when a slide show presentation starts. */
    onSlideShowBegin: [];
    /** Slide only. Fired when a slide show presentation ends. */
    onSlideShowEnd: [];
    /** Slide only. Fired after the slide changes during a slide show, before its content is displayed. */
    onSlideShowNextSlide: [];
    /** Slide only. Fired when the slide changes during a slide show, with the current and previous indices (`previousSlideIndex` is `-1` for the first slide). */
    onSlideShowSlideChanged: [data: { slideIndex: number; previousSlideIndex: number }];

    // Pdf only.
    /** Pdf only. Fired when a text selection ends, at the page and point where it ended. */
    onSelectionEnd: [page: number, x: number, y: number];
    /** Pdf only. Fired when a text selection is canceled. */
    onSelectionCancel: [];
};

type PluginEventName = keyof PluginEventMap | (string & {});
type PluginEventCallback<T = unknown> = (...args: T[]) => void;
type PluginEventHandler<K extends keyof PluginEventMap> = (...args: PluginEventMap[K]) => void;

/** Editor content events (paragraph/page changes) - a distinct registry from PluginEventName, which covers plugin-window-level events (theme, resize, ...) */
type PluginEditorEventName = 'onChangeCurrentPage' | 'onParagraphText' | 'onParagraphAdd' | 'onParagraphRemove' | string;

type PluginEditorEventCallback<T = unknown> = (...args: T[]) => void;

export type {
    ContextMenuShowEvent,
    PluginEventMap,
    PluginEventName,
    PluginEventCallback,
    PluginEventHandler,
    PluginEditorEventName,
    PluginEditorEventCallback,
};
