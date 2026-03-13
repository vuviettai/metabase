import { useListCollectionItemsQuery } from "metabase/api";

import { QUERY_ROOT_COLLECTION_ID } from "../../constants";
import { useOmniPickerContext } from "../../context";
import type { OmniPickerItem } from "../../types";
import { getCollectionItemsOptions } from "../../utils";

import { ItemList } from "./ItemList";

export const CollectionItemList = ({
  parentItem,
  pathIndex,
}: {
  parentItem: OmniPickerItem;
  pathIndex: number;
}) => {
  const { models, collectionTypeFilter } = useOmniPickerContext();

  const id =
    parentItem.model === "collection" &&
    parentItem.id === QUERY_ROOT_COLLECTION_ID
      ? "root"
      : !parentItem.id
        ? "root"
        : parentItem.id;

  const {
    data: collectionItems,
    error,
    isLoading,
  } = useListCollectionItemsQuery({
    id,
    namespace:
      "namespace" in parentItem && !!parentItem.namespace
        ? parentItem.namespace
        : undefined,
    collection_type: collectionTypeFilter,
    ...getCollectionItemsOptions({ models }),
  });

  return (
    <ItemList
      items={collectionItems?.data}
      pathIndex={pathIndex}
      isLoading={isLoading}
      error={error}
    />
  );
};
