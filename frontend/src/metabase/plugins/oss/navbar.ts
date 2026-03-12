import { t } from "ttag";

import type { AdminPath, State } from "metabase-types/store";

export type GetAdminNavbarItems = (
  user: State["currentUser"] | undefined,
) => AdminPath[];

const getDefaultAdminNavbarItemGetters = (): GetAdminNavbarItems[] => [
  () => [
    {
      name: t`Datasource`,
      path: "/admin/datasource",
      key: "datasource",
    },
    {
      name: t`Category`,
      path: "/admin/category",
      key: "category",
    },
  ],
];

export const PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS =
  getDefaultAdminNavbarItemGetters();

/**
 * @internal Do not call directly. Use the main reinitialize function from metabase/plugins instead.
 */
export function reinitialize() {
  PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS.length = 0;
  PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS.push(...getDefaultAdminNavbarItemGetters());
}
