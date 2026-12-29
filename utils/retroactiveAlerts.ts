const RETROACTIVE_ALERT_ID_PREFIX = "RT_";

/**
 * Whether an alert was circulated by the proprietary provider after the month
 * it belongs to. The provider marks these with an `RT_` alert ID prefix.
 * Global Forest Watch alerts are never retroactive, whatever their ID.
 *
 * @param {unknown} alertId - The alert ID, such as `RT_20260818200161660491`.
 * @param {unknown} [dataSource] - The alert's data source or provider name.
 * @returns {boolean} True for retroactive proprietary alerts.
 */
export const isRetroactiveAlert = (
  alertId: unknown,
  dataSource?: unknown,
): boolean =>
  dataSource !== "Global Forest Watch" &&
  String(alertId ?? "").startsWith(RETROACTIVE_ALERT_ID_PREFIX);
