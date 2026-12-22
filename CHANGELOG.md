# Changelog

Versions mirror the ONLYOFFICE editor release this package's types were generated from - see
[Versioning](README.md#versioning).

## 10.0.5

Generated from sdkjs `v10.0.5.58`. Against 10.0.0: 420 members and one event added, 271 retyped, 12
removed.

Breaking for callers that passed it:

- `ApiParagraph.InsertParagraph` no longer takes `beRNewPara`, in Document, Spreadsheet, Presentation
  and PDF. The method now always returns the inserted paragraph - before, it returned the current
  paragraph unless `beRNewPara` was `true` - so code that relied on the old default gets the other
  paragraph back without a type error. The Document Editor's `ApiDrawing.InsertParagraph` and the
  other drawing variants keep the argument.
- `Cell.Api.InsertPivotExistingWorksheet` no longer takes `confirmation`. The editor now always
  replaces the data under the pivot table when the call comes from the API, so the argument is gone
  rather than ignored.
- PDF annotations' `SetContents` and `SetSubject` take an optional string instead of `null`. Call
  them with no argument to clear the value.

Removed, because the editor narrowed them rather than this package dropping them: `SetTextFill`/
`GetTextFill` now apply to Document and PDF only (gone from Spreadsheet and Presentation), and
`Api.CreateShd` with the `ApiShd` methods is gone from Spreadsheet.

92 empty interfaces are gone - classes every one of whose members `@typeofeditors` assigns to other
editors, such as `Cell.ApiPresentation` or `Forms.ApiChartSeries`. They declared nothing and, being
empty, accepted any value assigned to them; 91 had been dead since the first release, and
`Cell.ApiShd` joined them in this one.

Runnable examples come from the documentation site at `v10.3.1`, and from office-js-api for the 172
members the site has no example for yet.

New in this release:

- Review changes in Document Editor: the `onReviewOutlineUpdate` event, which reports the review
  changes and comments in document order, and the `AcceptReviewChange`, `RejectReviewChange` and
  `MoveToReviewChange` methods, which take the ids it reports. Also `ResolveComments`, and
  `MoveToComment` can select the comment.
- `ApiParagraph.MoveCursorToStart` and `MoveCursorToEnd` no longer need a paid edition, and now
  work in Spreadsheet, Presentation and PDF as well as Document.
- `GetSelectionInfo` in Spreadsheet and Presentation.
- PDF: `ResetEmbeddedFonts` on drawings, paragraphs and runs, and form field roles - `ApiFormRoles`,
  `ApiDocument.GetFormRoles`/`GetFieldsByRole` and `GetRole`/`SetRole` on fields. The roles need a
  paid edition. Forms gains `ApiFormRoles` final and filled state.
- Presentation: `GetContentFit` on drawings (paid), comments by id and per slide.
- Spreadsheet: `ApiWorksheet.Copy`, the comment ranges of a sheet (paid) and of a comment,
  `ApiChart.GetSeriesFormulas`, and the pivot table data caption.
- `StoreConfig.platforms` (the new `PluginPlatform` type) - where a plugin works.
- `StoreConfig.keywords` (the new `PluginKeyword` and `PluginKeywords` types) - marketplace search
  words, for every language or per language.
- `VariationConfig.disableReasons`, `ButtonBase.ignoreDisabledToolbar`, the
  `onChangeToolbarDisableReasons` event and the `GetToolbarDisableReasons` method (the new
  `ToolbarDisableReason` type) - plugin button state while the editor toolbar is disabled.
- `attachEditorEvent` types the events shared by all editors, as `attachEvent` does.
- The `/methods` entry: every editor's `executeMethod` names, arguments and results without the
  plugin globals the root declares. With `/plugin` it is what a page driving the editor through the
  Automation API (`docEditor.createConnector()`) imports, where `window.Asc` does not exist.

Fixed:

- `onExternalMouseUp` and `onEnableMouseEvent` are no longer typed as `attachEvent` events or
  `event_on*` slots. The editor delivers them only to `Asc.plugin.onExternalMouseUp` and
  `Asc.plugin.onEnableMouseEvent`, so a handler attached the other way compiled and never ran.
  `onEnableMouseEvent` is now declared as a handler property, and both handlers are optional.
- `CloseWindow` takes the window id as a string - the `PluginWindow.id` GUID - not a number.
- `RemovePlugin`'s `backup` is an optional boolean. sdkjs documents it as a string, but the desktop
  editors read it only as a boolean, so a string meant "no backup".
- `PluginWindow.attachEvent` lets the caller name the payload type, `attachEvent<T>(name, (data: T)
  => void)`. A handler with a typed parameter used to be rejected; unnamed, the payload is `unknown`.
- `ToolbarMenuItem.type` is `"button" | "big-button"`. sdkjs documents it as `"button" | "..."`,
  which typed as the literal string `"..."` and rejected `"big-button"`. The editor builds the same
  large button for both values and silently skips any other, including the `"small-button"` that
  web-apps mentions only in a comment.
- `StartAction` and `EndAction` no longer carry a note that `GroupActions` needs a paid edition. The
  editor moved group actions to `StartGroupActions` and `EndGroupActions`, and the documentation
  site dropped the note.

## 10.0.0

First published release. Generated from sdkjs `v10.0.0.159`.
