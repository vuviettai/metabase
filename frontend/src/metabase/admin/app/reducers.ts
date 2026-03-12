import { createReducer } from "@reduxjs/toolkit";
import { t } from "ttag";

import { combineReducers } from "metabase/lib/redux";
import { isNotNull } from "metabase/lib/types";
import {
  PLUGIN_ADMIN_ALLOWED_PATH_GETTERS,
  PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS,
} from "metabase/plugins";
import { refreshCurrentUser } from "metabase/redux/user";
import type { AdminPath, AdminPathKey, State } from "metabase-types/store";

const getSuperAdminPaths = (): AdminPath[] => [
  {
    name: t`Settings`,
    path: "/admin/settings",
    key: "settings",
  },
  {
    name: t`Databases`,
    path: "/admin/databases",
    key: "databases",
  },
  {
    name: t`Embedding`,
    path: "/admin/embedding",
    key: "embedding",
  },
  {
    name: t`AI`,
    path: "/admin/metabot",
    key: "metabot",
  },
  {
    name: t`Table Metadata`,
    path: "/admin/datamodel",
    key: "data-model",
  },
  {
    name: t`People`,
    path: "/admin/people",
    key: "people",
  },
  {
    name: t`Permissions`,
    path: "/admin/permissions",
    key: "permissions",
  },
  {
    name: t`Performance`,
    path: "/admin/performance",
    key: "performance",
  },
  {
    name: t`Tools`,
    path: "/admin/tools",
    key: "tools",
  },
];

const getAppDefaultPaths = (): AdminPath[] => [
  {
    name: t`People`,
    path: "/admin/people",
    key: "people",
  },
  {
    name: t`Permissions`,
    path: "/admin/permissions",
    key: "permissions",
  },
];

const getPluginAdminPaths = (user: State["currentUser"] | undefined) => {
  return PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS.map((getter) => {
    return getter(user);
  }).flat();
};

const getAppAdminPaths = (user: State["currentUser"] | undefined) => {
  return [...getAppDefaultPaths(), ...getPluginAdminPaths(user)];
};

const getAllowedPaths = (user: State["currentUser"]) => {
  return PLUGIN_ADMIN_ALLOWED_PATH_GETTERS.map((getter) => {
    return getter(user);
  })
    .flat()
    .reduce((acc, pathKey) => {
      acc.add(pathKey);
      return acc;
    }, new Set<AdminPathKey>());
};

export const getAdminPaths = (
  state?: Pick<State, "currentUser">,
): AdminPath[] => {
  const user = state?.currentUser;

  if (user?.is_superuser) {
    return getSuperAdminPaths();
  }

  if (!user) {
    return getAppAdminPaths(user);
  }

  const allowedPaths = getAllowedPaths(user);
  const candidatePaths = getAppAdminPaths(user);

  return candidatePaths
    .filter((path) => (allowedPaths.has(path.key) ? path : null))
    .filter(isNotNull);
};

const paths = createReducer(getAdminPaths(), (builder) => {
  builder.addCase(refreshCurrentUser.fulfilled, (state, { payload: user }) => {
    if (user?.is_superuser) {
      return user?.is_installer ? getSuperAdminPaths() : getAppAdminPaths(user);
    }

    const allowedPaths = getAllowedPaths(user);
    const candidatePaths = getAppAdminPaths(user);

    return candidatePaths
      .filter((path) => (allowedPaths.has(path.key) ? path : null))
      .filter(isNotNull);
  });
});

export const appReducer = combineReducers({
  paths,
});
