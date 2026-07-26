/** How long (ms) before a visitor is considered inactive */
export const ACTIVE_VISITOR_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

/** Polling interval (ms) for active visitor count when Realtime is unavailable */
export const ACTIVE_VISITOR_POLL_INTERVAL_MS = 30 * 1000; // 30 seconds

/**
 * How long (ms) a visitor session survives without activity before the next
 * page view starts a fresh session. Sessions are shared across all tabs of the
 * same browser, so this — not tab lifetime — is what bounds a session.
 */
export const SESSION_INACTIVITY_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

/**
 * How long (ms) a registered tab may go without refreshing its heartbeat before
 * it is treated as gone. Covers tabs killed without firing `pagehide`
 * (crash, force quit) so they can't keep a session live forever.
 */
export const TAB_REGISTRY_STALE_MS = 90 * 1000; // 3x the duration heartbeat

/** Ignore interest engagements shorter than this (noise filter) */
export const INTEREST_MIN_ENGAGEMENT_MS = 500;

/** How often (ms) to flush batched element engagement deltas */
export const INTEREST_FLUSH_INTERVAL_MS = 8_000;

/** Cap each replay step duration in the journey player (ms) */
export const JOURNEY_REPLAY_STEP_CAP_MS = 3_000;

/** Minimum replay step duration so fast pages remain visible (ms) */
export const JOURNEY_REPLAY_STEP_MIN_MS = 800;

/** Number of page views in the spike window to trigger a traffic spike alert */
export const TRAFFIC_SPIKE_THRESHOLD = 5;

/** Time window (ms) for traffic spike detection */
export const TRAFFIC_SPIKE_WINDOW_MS = 10 * 60 * 1000; // 10 minutes

/** Cooldown (ms) between traffic spike alerts */
export const TRAFFIC_SPIKE_COOLDOWN_MS = 15 * 60 * 1000; // 15 minutes

/** How long (ms) a toast stays visible before auto-dismissing */
export const TOAST_AUTO_DISMISS_MS = 8 * 1000; // 8 seconds

/** Maximum number of visible toasts at once */
export const TOAST_MAX_VISIBLE = 3;

/** How long (ms) the changes banner stays visible before auto-hiding */
export const BANNER_AUTO_HIDE_MS = 60 * 1000; // 60 seconds

/** Interval (ms) for saving dashboard visit snapshot while tab is active */
export const SNAPSHOT_SAVE_INTERVAL_MS = 30 * 1000; // 30 seconds
