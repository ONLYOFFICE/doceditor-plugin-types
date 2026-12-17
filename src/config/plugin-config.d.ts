// config.json shape - ButtonConfig/VariationConfig/PluginConfig and their supporting types.
// PluginInfo is not here even though it also describes config-shaped data: it's a runtime-plugin
// concept (window.Asc.plugin.info), not a static config.json shape, so it lives in ./src/plugin/plugin.d.ts.

interface ButtonConfig {
    /**
     * Hide this button when the document is open read-only. Opt-out: read as `isViewer !== false`,
     * so the button shows in viewer mode unless this is `false`.
     *
     * Note the opposite sense of {@link VariationConfig.isViewer}, which is opt-in and defaults to
     * hidden. Same name, same file, inverted default.
     */
    isViewer?: boolean;
    primary?: boolean;
    text: string;
    textLocale?: Record<string, string>;
}

type EditorType = 'word' | 'cell' | 'slide' | 'pdf';

type IconScale = '100%' | '125%' | '150%' | '175%' | '200%';

type IconScaleEntry = {
    active?: string;
    hover?: string;
    normal: string;
};

type IconConfig = {
    [K in IconScale]?: IconScaleEntry;
} & {
    /** Light/dark icon set variant - real-world config.json files pair this with `theme`. */
    style?: 'light' | 'dark';
    /** Icon theme name, e.g. `"flat"`/`"flatDark"` - not a fixed enum in practice. */
    theme?: string;
    /** Fallback used for any scale not otherwise listed. */
    default?: IconScaleEntry;
};

type InitDataType = 'text' | 'html' | 'ole' | 'desktop' | 'desktop-external' | 'none' | 'sign';

type MenuType = 'left' | 'right';

interface PluginConfig {
    $schema?: string;
    baseUrl?: string;
    /**
     * Places the plugin in its own group in the **Plugins** tab, separated from the rest. Omitted,
     * the plugin joins the last group. Read as `item.group.name` / `item.group.rank`.
     */
    group?: {
        name: string;
        /** Position of the group in the tab, an integer from 1. */
        rank: number;
    };
    guid: string;
    /** A help/support link for the plugin. */
    help?: string;
    /** On desktop editors, serves the plugin through the `onlyoffice://` custom scheme instead of `file://`, so it gets a real origin with working CORS and a secure context. */
    onlyofficeScheme?: boolean;
    /**
     * Media the plugin's frames may use: `"camera"`, `"microphone"`, `"display-capture"` (screen
     * sharing). The editor delegates only these to the plugin's iframe and the windows it opens, so
     * without them `getUserMedia`, `getDisplayMedia` and speech recognition fail with
     * `NotAllowedError`, and a frame the plugin nests gets none of them either. List only what the
     * plugin uses: the browser's prompt names the editor's site, not the plugin, and an earlier grant
     * to that site reaches the plugin without a prompt. An editor that does not read the field ignores it.
     */
    mediaAccess?: ('camera' | 'microphone' | 'display-capture')[];
    minVersion?: string;
    name: string;
    nameLocale?: Record<string, string>;
    /** The plugin author who proposed the plugin for publication. */
    offered?: string;
    variations: VariationConfig[];
    /**
     * The plugin's own version, e.g. `"1.0"`. Optional per the reference, and genuinely omitted by
     * shipped plugins - `guid`, `name` and `variations` are the only required top-level fields.
     */
    version?: string;
}

interface InstalledPluginInfo {
    baseUrl: string;
    canRemoved: boolean;
    guid: string;
    obj: PluginConfig;
    removed?: boolean;
}

type PluginPlatform = 'web' | 'desktop';

/**
 * One word or short phrase people type into the marketplace search.
 * @minLength 1
 * @maxLength 30
 */
type PluginKeyword = string;

/**
 * Search words for one language - kept short so the list names what the plugin does rather than
 * every popular term.
 * @maxItems 7
 * @uniqueItems true
 */
type PluginKeywords = PluginKeyword[];

/**
 * A reason for disabling the editor toolbar, as `VariationConfig.disableReasons` and the
 * `onChangeToolbarDisableReasons` event name it. More may be added in future versions.
 * @since 10.0.3
 */
type ToolbarDisableReason =
    | 'not-loaded'
    | 'background-open'
    | 'refresh-file'
    | 'show-about'
    | 'reconnect'
    | 'disconnect'
    | 'unknown'
    | 'mailmerge'
    | 'signature'
    | 'send-for-signing'
    | 'setlink'
    | (string & {});

interface StoreConfig {
    background?: {
        dark: string;
        light: string;
    };
    categories?: string[];
    icons?: {
        dark: string;
        light: string;
    };
    /**
     * Where the plugin works: `web` - the editors in a browser, `desktop` - the desktop editors, in
     * either of their modes (local files or a connected cloud). Omit it when the plugin works
     * everywhere.
     */
    platforms?: PluginPlatform[];
    /**
     * Words the marketplace search finds the plugin by, besides its name. A plain array is searched
     * whatever the interface language. An object maps a language to its own words, keyed like
     * `nameLocale` (`ru`, `pt-BR`); a search typed in Latin letters also looks at the `en` words.
     */
    keywords?: PluginKeywords | Record<string, PluginKeywords>;
    screenshots?: string[];
}

interface VariationConfig {
    /**
     * Start a background plugin by itself. A background plugin bundled with the product starts
     * anyway (from 9.0.4); one the user installed - from the plugin manager, say - otherwise runs
     * only after the user turns it on under Background plugins. With `autostart: true` it starts
     * unless it has been stopped.
     *
     * Stopping overrides it: turning the plugin off under Background plugins - or any close of the
     * running background plugin, including its own `executeCommand("close", "")` - puts it on a
     * stopped list, and it stays off until turned on again. That list lives in the browser's
     * `localStorage`, so another browser, another device or cleared site data starts it again.
     *
     * Background variations only - `type` of `"background"`. Read as `autostart === true`.
     * @since 10.0.0
     */
    autostart?: boolean;
    /** Defaults to no buttons (an empty toolbar) when omitted - routinely omitted in practice. */
    buttons?: ButtonConfig[];
    cryptoDisabledForExternalCloud?: string;
    cryptoDisabledForInternalCloud?: string;
    cryptoDisabledOnStart?: string;
    cryptoMode?: string;
    description: string;
    descriptionLocale?: Record<string, string>;
    EditorsSupport: EditorType[];
    events?: string[];
    fixedSize?: boolean;
    /**
     * Header buttons the editor leaves out of the plugin's window or panel: `"close"` the window's
     * close button, `"docked"` the button that docks a window into a panel or undocks a panel (shown
     * only with `isCanDocked`), `"collapse"` the panel's collapse button. An unknown value is ignored.
     * @since 9.5.0
     */
    hiddenHeaderButtons?: ('close' | 'docked' | 'collapse')[];
    /** Some plugins use the same rich per-scale shape here as `icons2` instead of a plain path/map. */
    icons?: Record<string, string> | string[] | string | IconConfig[];
    icons2?: IconConfig[];
    initData?: string;
    initDataType?: InitDataType;
    initOnSelectionChanged?: boolean;
    isCanDocked?: boolean;
    isCustomWindow?: boolean;
    /**
     * Hide a viewer-enabled variation from the viewer's plugin list after all. Only consulted when
     * `isViewer` is `true`, and read as `isDisplayedInViewer !== false`.
     */
    isDisplayedInViewer?: boolean;
    isInsideMode?: boolean;
    isModal?: boolean;
    /** Whether the variation's content needs sequential numbering (used by some panel plugins). */
    /**
     * Whether the created panel starts expanded (`true`, the default) or collapsed (`false`).
     *
     * Panel variations only - `type` of `"panel"` or `"panelRight"`. The side-menu button and the
     * panel are created either way; `false` only skips expanding it on render, leaving the user to
     * open it from the button. Read as `isActivated !== false`, so omitting it and setting it to
     * `true` are the same - only `false` does anything.
     * @since 8.3.0
     */
    isActivated?: boolean;
    isSystem?: boolean;
    isTargeted?: boolean;
    isUpdateOleOnResize?: boolean;
    /**
     * Offer this variation when the document is open read-only. Opt-in, default `false`: in edit
     * mode a variation is listed regardless, and in viewer mode only `isViewer: true` puts it
     * there - subject to `isDisplayedInViewer`, which can hide it again.
     *
     * The editor's test is `isEdit || isViewer && isDisplayedInViewer !== false`. Note that
     * {@link ButtonConfig.isViewer} is the opposite: opt-out, shown unless set to `false`.
     */
    isViewer?: boolean;
    /** Omitted in practice about as often as it's set explicitly. */
    isVisual?: boolean;
    /**
     * The reasons for disabling the editor toolbar that also disable the plugin button. If it is not
     * specified, any reason disables the button. While the document is loading or being refreshed,
     * or the About panel is open, the button is always disabled. Read from the first variation only.
     * @since 10.0.3
     */
    disableReasons?: ToolbarDisableReason[];
    menu?: MenuType;
    /** executeMethod names this variation calls - purely descriptive/documentation, not enforced. */
    methods?: string[];
    name?: string;
    nameLocale?: Record<string, string>;
    /** Store listing screenshots for this specific variation (see also StoreConfig.screenshots). */
    screens?: string[];
    size?: number[];
    store?: StoreConfig;
    type?: VariationType;
    url: string;
}

type VariationType = 'window' | 'panel' | 'panelRight' | 'background' | 'system';

export type {
    ButtonConfig,
    EditorType,
    IconScale,
    IconScaleEntry,
    IconConfig,
    InitDataType,
    MenuType,
    PluginConfig,
    PluginKeyword,
    PluginKeywords,
    PluginPlatform,
    ToolbarDisableReason,
    InstalledPluginInfo,
    StoreConfig,
    VariationConfig,
    VariationType,
};
