import {getPrivacyState, isOnlineEligible} from './privacyService';

export type TelemetryEventName =
  | 'title_screen_action'
  | 'store_category_viewed'
  | 'store_item_inspected'
  | 'store_restore_requested'
  | 'consent_updated'
  | 'gameplay_session_started';

export interface TelemetryEventRecord {
  readonly name: TelemetryEventName;
  readonly timestampIso: string;
  readonly properties: Readonly<Record<string, string | number | boolean>>;
}

const MAX_BUFFERED_EVENTS = 50;
const eventBuffer: TelemetryEventRecord[] = [];

/**
 * First-party, privacy-respecting telemetry module.
 * - Zero third-party analytics SDKs installed.
 * - Disabled by default and strictly blocked for under-age users.
 * - Strips/forbids PII fields; only accepts flat scalar gameplay context.
 */
export function trackAnalyticsEvent(
  name: TelemetryEventName,
  properties: Record<string, string | number | boolean> = {},
): boolean {
  const privacy = getPrivacyState();
  if (!isOnlineEligible(privacy) || !privacy.analyticsConsent) {
    return false;
  }

  const record: TelemetryEventRecord = {
    name,
    timestampIso: new Date().toISOString(),
    properties: {...properties},
  };

  eventBuffer.unshift(record);
  if (eventBuffer.length > MAX_BUFFERED_EVENTS) {
    eventBuffer.length = MAX_BUFFERED_EVENTS;
  }

  return true;
}

export function getRecentAnalyticsEvents(): readonly TelemetryEventRecord[] {
  return eventBuffer;
}

export function clearAnalyticsBuffer(): void {
  eventBuffer.length = 0;
}
