/**
 * Prototype flags — the single place where local-only behaviours are declared.
 *
 * Rules (CLANN prototype table, P1a):
 *   * a prototype control is LOCAL_ONLY: it may show a local status message and
 *     must never call an endpoint, write data or ask for permission;
 *   * the flag name is used verbatim in `data-prototype` on the control and on
 *     the status the control activates;
 *   * switching a flag off leaves the same geometry in place, with a
 *     non-interactive decorative slot instead of a control (no click, no status);
 *   * mock data, if any is ever needed, lives only in src/mocks/ and is never
 *     presented as real information.
 *
 * Both flags below are enabled for the P1a founder review and cover only the
 * mobile light home header. Nothing here is a feature gate for a real feature.
 */

/**
 * Bell in the combined calendar/notification pill.
 * LOCAL_ONLY — toggles the local status "Notifications are coming soon."
 */
export const mobileHomeNotifications = {
  name: "mobileHomeNotifications",
  enabled: true,
};

/**
 * Pencil next to the location label.
 * LOCAL_ONLY — toggles the local status "Location editing is coming soon."
 */
export const mobileHomeLocationEdit = {
  name: "mobileHomeLocationEdit",
  enabled: true,
};

/**
 * Cultural Events tile in the P1c Explore your Clann grid.
 * LOCAL_ONLY — toggles the local status "Cultural events are coming soon."
 * It has no matching filter, so it must never change the category or fetch.
 */
export const mobileExploreCultural = {
  name: "mobileExploreCultural",
  enabled: true,
};
