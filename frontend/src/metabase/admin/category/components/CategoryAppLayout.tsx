import type React from "react";
import { t } from "ttag";

import {
  AdminNavItem,
  AdminNavWrapper,
} from "metabase/admin/components/AdminNav";
import { AdminSettingsLayout } from "metabase/common/components/AdminLayout/AdminSettingsLayout";

export const CategoryApp = ({ children }: { children: React.ReactNode }) => {
  return (
    <AdminSettingsLayout
      maw="80rem"
      sidebar={
        <AdminNavWrapper aria-label="category-nav">
          <AdminNavItem
            label={t`Đơn vị hành chính`}
            path="/admin/category/administrative-unit"
          />
          <AdminNavItem label={t`Đơn vị`} path="/admin/category/tree-unit" />
          <AdminNavItem label={t`Dân tộc`} path="/admin/category/ethnicity" />
        </AdminNavWrapper>
      }
    >
      {children}
    </AdminSettingsLayout>
  );
};
