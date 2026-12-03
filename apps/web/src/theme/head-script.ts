import { type ResolvedThemeSystemConfig, resolveThemeConfig } from './config';
import { deriveCapabilities } from './entitlements';
import { generatePresetTokens } from './generator';
import type { SemanticTokens, ThemeSystemConfig } from './types';

function buildStaticTokenMap(
  resolved: ResolvedThemeSystemConfig,
): Record<string, { light: SemanticTokens; dark: SemanticTokens }> {
  const map: Record<string, { light: SemanticTokens; dark: SemanticTokens }> = {};
  for (const preset of resolved.presets) {
    map[preset.id] = generatePresetTokens(preset);
  }
  for (const profile of resolved.profiles) {
    for (const preset of profile.provisionedPresets) {
      map[preset.id] = generatePresetTokens(preset);
    }
  }
  return map;
}

function buildProfileEntitlementMap(resolved: ResolvedThemeSystemConfig) {
  const map: Record<
    string,
    {
      defaultPresetId: string;
      defaultMode: string;
      allowIds: string[];
      canSwitchPreset: boolean;
      canSwitchMode: boolean;
      canUseSeedBuilder: boolean;
      canManageRules: boolean;
    }
  > = {};

  for (const profile of resolved.profiles) {
    const caps = deriveCapabilities(profile);
    map[profile.userId] = {
      defaultPresetId: profile.defaultPresetId,
      defaultMode: profile.defaultMode,
      allowIds: profile.provisionedPresets.map((p) => p.id),
      canSwitchPreset: caps.canSwitchPreset,
      canSwitchMode: caps.canSwitchMode,
      canUseSeedBuilder: caps.canUseSeedBuilder,
      canManageRules: caps.canManageRules,
    };
  }
  return map;
}

/**
 * Generates the synchronous blocking <head> script that resolves profile entitlements,
 * route/workspace rules, OS color preference, and custom token overrides before first paint.
 */
export function getBlockingThemeInitScript(config?: ThemeSystemConfig): string {
  const resolved = resolveThemeConfig(config);
  const serializedBuiltins = JSON.stringify(buildStaticTokenMap(resolved)).replace(/</g, '\\u003c');
  const serializedProfiles = JSON.stringify(buildProfileEntitlementMap(resolved)).replace(
    /</g,
    '\\u003c',
  );
  const serializedDefaults = JSON.stringify({
    defaultProfileId: resolved.defaultProfileId,
    globalPresetId: resolved.defaultPresetId,
    globalMode: resolved.defaultMode,
    rules: resolved.defaultRules,
  }).replace(/</g, '\\u003c');
  const serializedWorkspaceCfg = JSON.stringify(resolved.workspaceMatching).replace(
    /</g,
    '\\u003c',
  );

  return `(function(){
  try {
    var BUILTINS = ${serializedBuiltins};
    var PROFILES = ${serializedProfiles};
    var DEFAULTS = ${serializedDefaults};
    var WORKSPACE_CFG = ${serializedWorkspaceCfg};
    var STORAGE_BASE = ${JSON.stringify(resolved.storageKeyBase)};
    var TOKENS_BASE = ${JSON.stringify(resolved.tokensCacheKeyBase)};
    var PROFILE_KEY = ${JSON.stringify(resolved.activeProfileKey)};
    var COOKIE_NAME = ${JSON.stringify(resolved.cookieName)};

    function normPath(p) {
      var clean = String(p || '/').split('?')[0].split('#')[0].trim();
      if (!clean || clean === '/') return '/';
      var s = clean.charAt(0) === '/' ? clean : '/' + clean;
      return s.length > 1 && s.charAt(s.length - 1) === '/' ? s.slice(0, -1) : s;
    }

    function wsSlug(p) {
      var np = normPath(p);
      var slug = null;
      if (WORKSPACE_CFG && WORKSPACE_CFG.mode === 'first-segment') {
        var sharedPaths = WORKSPACE_CFG.sharedPaths || [];
        var isShared = false;
        for (var i = 0; i < sharedPaths.length; i++) {
          if (normPath(sharedPaths[i]) === np) { isShared = true; break; }
        }
        if (isShared) {
          var qps = WORKSPACE_CFG.queryParams || [];
          if (qps.length) {
            try {
              var sp = new URLSearchParams(window.location.search || '');
              for (var q = 0; q < qps.length; q++) {
                var qv = sp.get(qps[q]);
                if (qv && qv.trim()) { slug = qv.trim(); break; }
              }
            } catch (_) {}
          }
          if (!slug && WORKSPACE_CFG.sessionStorageKey) {
            try {
              var sv = window.sessionStorage.getItem(WORKSPACE_CFG.sessionStorageKey);
              if (sv && sv.trim()) slug = sv.trim();
            } catch (_) {}
          }
          if (!slug && WORKSPACE_CFG.sharedFallbackSlug) {
            slug = WORKSPACE_CFG.sharedFallbackSlug;
          }
        }
        if (!slug) {
          if (np === '/') {
            slug = WORKSPACE_CFG.rootSlug || null;
          } else {
            var seg = np.slice(1).split('/')[0] || '';
            slug = seg ? decodeURIComponent(seg) : null;
          }
        }
      } else {
        var m = np.match(/^\\/workspace\\/([^/]+)(?:\\/|$)/i);
        slug = m ? decodeURIComponent(m[1]) : null;
      }
      if (slug && WORKSPACE_CFG && WORKSPACE_CFG.aliases) {
        var alias = WORKSPACE_CFG.aliases[String(slug).toLowerCase()];
        if (alias) slug = alias;
      }
      return slug || null;
    }

    function ruleScore(rule, path) {
      if (!rule || !rule.enabled || !rule.pattern) return -1;
      var np = normPath(path);
      var pat = String(rule.pattern).trim();
      if (!pat) return -1;
      if (rule.matchType === 'exact') {
        var ep = normPath(pat);
        return np === ep ? 3000 + ep.length : -1;
      }
      if (rule.matchType === 'workspace') {
        var active = wsSlug(np);
        if (!active) return -1;
        var target = pat.replace(/^\\/?workspace\\//i, '').replace(/^\\/+|\\/+$/g, '');
        return target && active.toLowerCase() === target.toLowerCase() ? 2000 + target.length : -1;
      }
      if (rule.matchType === 'glob') {
        var escaped = pat.replace(/[.+?^{}()|[\\]\\\\$]/g, '\\\\$&').replace(/\\*/g, '.*');
        return new RegExp('^' + escaped + '$', 'i').test(np) ? 1500 + pat.replace(/\\*/g, '').length : -1;
      }
      if (rule.matchType === 'prefix') {
        var px = normPath(pat);
        if (px === '/') return 1001;
        return np === px || np.indexOf(px + '/') === 0 ? 1000 + px.length : -1;
      }
      return -1;
    }

    function readCookie() {
      var pairs = document.cookie ? document.cookie.split(';') : [];
      for (var i = 0; i < pairs.length; i++) {
        var part = pairs[i].trim();
        if (part.indexOf(COOKIE_NAME + '=') === 0) {
          return JSON.parse(decodeURIComponent(part.slice(COOKIE_NAME.length + 1)));
        }
      }
      return null;
    }

    var activeUserId = DEFAULTS.defaultProfileId;
    try {
      var savedProfile = window.localStorage.getItem(PROFILE_KEY);
      if (savedProfile && PROFILES[savedProfile]) activeUserId = savedProfile;
    } catch (_) {}

    var profile = PROFILES[activeUserId] || PROFILES[DEFAULTS.defaultProfileId];
    var storageKey = activeUserId === DEFAULTS.defaultProfileId ? STORAGE_BASE : STORAGE_BASE + ':' + activeUserId;
    var tokensKey = activeUserId === DEFAULTS.defaultProfileId ? TOKENS_BASE : TOKENS_BASE + ':' + activeUserId;

    var store = null;
    try {
      var raw = window.localStorage.getItem(storageKey);
      if (raw) store = JSON.parse(raw);
    } catch (_) {}
    if (!store) {
      try {
        var c = readCookie();
        if (c && (!c.userId || c.userId === activeUserId)) store = c;
      } catch (_) {}
    }
    if (!store) store = { globalPresetId: profile.defaultPresetId, globalMode: profile.defaultMode, rules: DEFAULTS.rules };

    var tokenCache = {};
    try {
      var rawTokens = window.localStorage.getItem(tokensKey);
      if (rawTokens) tokenCache = JSON.parse(rawTokens) || {};
    } catch (_) {}

    var path = window.location.pathname || '/';
    var bestRule = null;
    if (profile.canManageRules) {
      var rules = Array.isArray(store.rules) ? store.rules : DEFAULTS.rules;
      var bestScore = -1;
      for (var r = 0; r < rules.length; r++) {
        var sc = ruleScore(rules[r], path);
        if (sc > bestScore) {
          bestScore = sc;
          bestRule = rules[r];
        }
      }
    }

    var baseMode = profile.canSwitchMode ? (store.globalMode || profile.defaultMode) : profile.defaultMode;
    var presetId = profile.canSwitchPreset
      ? (bestRule ? bestRule.presetId : (store.globalPresetId || profile.defaultPresetId))
      : profile.defaultPresetId;
    var modePref = profile.canSwitchMode && bestRule && bestRule.mode && bestRule.mode !== 'inherit'
      ? bestRule.mode
      : baseMode;

    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var mode = modePref === 'light' || modePref === 'dark' ? modePref : (prefersDark ? 'dark' : 'light');

    var allowedBuiltIn = profile.allowIds.indexOf(presetId) !== -1;
    var customAllowed = profile.canUseSeedBuilder && tokenCache[presetId];
    var pair = customAllowed ? tokenCache[presetId] : (allowedBuiltIn ? BUILTINS[presetId] : null);
    if (!pair) {
      presetId = profile.defaultPresetId;
      pair = tokenCache[presetId] || BUILTINS[presetId];
    }

    var tokens = pair && pair[mode];
    var root = document.documentElement;
    root.setAttribute('data-mode', mode);
    root.setAttribute('data-preset', presetId);
    root.setAttribute('data-theme-source', bestRule ? 'rule' : 'global');
    root.style.colorScheme = mode;

    if (tokens) {
      var keys = Object.keys(tokens);
      for (var k = 0; k < keys.length; k++) {
        root.style.setProperty(keys[k], tokens[keys[k]]);
      }
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta && tokens['--bg-canvas']) {
        meta.setAttribute('content', tokens['--bg-canvas']);
      }
    }
  } catch (_) {}
})();`;
}
