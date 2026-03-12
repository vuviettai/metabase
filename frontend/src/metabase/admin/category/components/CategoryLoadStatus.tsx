import { t } from "ttag";

import { Text } from "metabase/ui";

export const CategoryLoadStatus = ({
  loading,
  error,
}: {
  loading: boolean;
  error: string | null;
}) => {
  if (loading) {
    return <Text c="text-secondary">{t`Loading...`}</Text>;
  }

  if (error) {
    return <Text c="text-secondary">{error}</Text>;
  }

  return null;
};
