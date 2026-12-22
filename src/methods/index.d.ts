// executeMethod names, arguments and results of every editor - `WordMethodName`, `WordMethodArgs`,
// `WordMethodReturn`, ... - and nothing else.
//
// The root entry exports the same names but also declares the plugin globals (`window.Asc`, `Asc`),
// so a project that is not a plugin - the page that embeds the editor and drives it through
// `docEditor.createConnector()` - would see `window.Asc.plugin` compile where no such object exists.
// The generated method files declare no globals and import nothing, so this entry carries none.
// Event names and payloads come the same way from `./plugin`. See test/connector-contract.ts.

export type * from "../generated/word-methods";
export type * from "../generated/cell-methods";
export type * from "../generated/slide-methods";
export type * from "../generated/pdf-methods";
export type * from "../generated/forms-methods";
