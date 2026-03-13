import { t } from "ttag";

import type { CollectionTreeItem } from "metabase/entities/collections";
import type { CollectionContentModel } from "metabase-types/api";
import type { AdminPath, State } from "metabase-types/store";

export type GetAdminNavbarItems = (
  user: State["currentUser"] | undefined,
) => AdminPath[];

type GetQuestionCollectionsForSidebar = (args: {
  collections: CollectionTreeItem[];
}) => CollectionTreeItem[];

type GetDashboardCollectionsForSidebar = (args: {
  collections: CollectionTreeItem[];
}) => CollectionTreeItem[];

const QUERY_CONTENT_MODELS = new Set<CollectionContentModel>([
  "card",
  "dataset",
  "metric",
]);

const DASHBOARD_CONTENT_MODELS = new Set<CollectionContentModel>(["dashboard"]);

function getCollectionContainsQuery(
  collection: Pick<CollectionTreeItem, "here" | "below">,
  {
    contentModels: allowedContentModels,
    includeWhenMetadataIsMissing,
  }: {
    contentModels: Set<CollectionContentModel>;
    includeWhenMetadataIsMissing: boolean;
  },
) {
  const contentModels = [
    ...(collection.here ?? []),
    ...(collection.below ?? []),
  ];

  if (contentModels.length === 0) {
    return includeWhenMetadataIsMissing;
  }

  return contentModels.some((model) => allowedContentModels.has(model));
}

function getCollectionsByContentModel(
  collections: CollectionTreeItem[],
  {
    contentModels,
    includeWhenMetadataIsMissing,
  }: {
    contentModels: Set<CollectionContentModel>;
    includeWhenMetadataIsMissing: boolean;
  },
): CollectionTreeItem[] {
  return collections.flatMap((collection) => {
    const children = getCollectionsByContentModel(collection.children ?? [], {
      contentModels,
      includeWhenMetadataIsMissing,
    });
    const containsContentModel = getCollectionContainsQuery(collection, {
      contentModels,
      includeWhenMetadataIsMissing,
    });

    if (!containsContentModel && children.length === 0) {
      return [];
    }

    return {
      ...collection,
      children,
    };
  });
}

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

const getDefaultPluginNavbar = () => ({
  getQuestionCollectionsForSidebar: ({
    collections,
  }: {
    collections: CollectionTreeItem[];
  }) =>
    getCollectionsByContentModel(collections, {
      contentModels: QUERY_CONTENT_MODELS,
      includeWhenMetadataIsMissing: true,
    }),
  getDashboardCollectionsForSidebar: ({
    collections,
  }: {
    collections: CollectionTreeItem[];
  }) =>
    getCollectionsByContentModel(collections, {
      contentModels: DASHBOARD_CONTENT_MODELS,
      includeWhenMetadataIsMissing: false,
    }),
});

export const PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS =
  getDefaultAdminNavbarItemGetters();

export const PLUGIN_NAVBAR: {
  getQuestionCollectionsForSidebar: GetQuestionCollectionsForSidebar;
  getDashboardCollectionsForSidebar: GetDashboardCollectionsForSidebar;
} = getDefaultPluginNavbar();

/**
 * @internal Do not call directly. Use the main reinitialize function from metabase/plugins instead.
 */
export function reinitialize() {
  PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS.length = 0;
  PLUGIN_ADMIN_NAVBAR_ITEM_GETTERS.push(...getDefaultAdminNavbarItemGetters());
  Object.assign(PLUGIN_NAVBAR, getDefaultPluginNavbar());
}
