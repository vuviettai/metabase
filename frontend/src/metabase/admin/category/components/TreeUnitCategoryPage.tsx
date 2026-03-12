import cx from "classnames";
import type React from "react";
import { useEffect, useState } from "react";
import { t } from "ttag";

import {
  SettingsPageWrapper,
  SettingsSection,
} from "metabase/admin/components/SettingsSection";
import { PaginationControls } from "metabase/common/components/PaginationControls";
import AdminS from "metabase/css/admin.module.css";
import CS from "metabase/css/core/index.css";
import { Button, Group, Modal, Stack, Text, TextInput } from "metabase/ui";

import { CategoryLoadStatus } from "./CategoryLoadStatus";
import { CategorySearchFilter } from "./CategorySearchFilter";
import { requestJson } from "./api";
import { getMutationErrorMessage } from "./errors";
import { PAGE_SIZE, type TreeUnitPayload, type TreeUnitRow } from "./types";
import { useCategoryRows } from "./useCategoryRows";

export const TreeUnitCategoryPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const { rows, total, loading, error, reload } = useCategoryRows<TreeUnitRow>(
    "/api/category/tree-unit",
    {
      query: searchQuery,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    },
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [form, setForm] = useState<TreeUnitPayload>({
    MA_DONVI: "",
    TEN_DONVI: "",
    MA_DONVI_CHA: null,
    LEVEL_NAME: "",
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      MA_DONVI: "",
      TEN_DONVI: "",
      MA_DONVI_CHA: null,
      LEVEL_NAME: "",
    });
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetForm();
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const onSave = async (event: React.FormEvent) => {
    event.preventDefault();
    setMutationError(null);

    try {
      await requestJson(
        editingId === null
          ? "/api/category/tree-unit"
          : `/api/category/tree-unit/${editingId}`,
        {
          method: editingId === null ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            MA_DONVI_CHA: form.MA_DONVI_CHA?.trim() ? form.MA_DONVI_CHA : null,
          }),
        },
      );
      closeModal();
      await reload();
    } catch (error) {
      setMutationError(getMutationErrorMessage(error));
    }
  };

  const onDelete = async (id: number) => {
    if (!window.confirm(t`Bạn có chắc muốn xóa bản ghi này?`)) {
      return;
    }

    setMutationError(null);

    try {
      await requestJson(`/api/category/tree-unit/${id}`, {
        method: "DELETE",
      });

      if (editingId === id) {
        resetForm();
      }

      await reload();
    } catch (error) {
      setMutationError(getMutationErrorMessage(error));
    }
  };

  const onEdit = (row: TreeUnitRow) => {
    setEditingId(row.id);
    setForm({
      MA_DONVI: row.MA_DONVI,
      TEN_DONVI: row.TEN_DONVI,
      MA_DONVI_CHA: row.MA_DONVI_CHA,
      LEVEL_NAME: row.LEVEL_NAME,
    });
    setIsModalOpen(true);
  };

  const maxPage = Math.max(0, Math.ceil(total / PAGE_SIZE) - 1);
  const currentPage = Math.min(page, maxPage);

  useEffect(() => {
    if (page > maxPage) {
      setPage(maxPage);
    }
  }, [page, maxPage]);

  return (
    <SettingsPageWrapper title={t`Đơn vị`}>
      <SettingsSection>
        <Group justify="space-between" mb="md">
          <CategorySearchFilter
            onSearch={(value) => {
              setPage(0);
              setSearchQuery(value);
            }}
            placeholder={t`Tìm kiếm đơn vị cây...`}
          />
          <Button onClick={openCreateModal}>{t`Tạo mới`}</Button>
        </Group>

        <Modal
          opened={isModalOpen}
          onClose={closeModal}
          title={
            editingId === null ? t`Tạo đơn vị cây` : t`Cập nhật đơn vị cây`
          }
          padding="xl"
        >
          <form onSubmit={onSave}>
            <Stack>
              <TextInput
                label={t`Mã đơn vị`}
                value={form.MA_DONVI}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    MA_DONVI: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Tên đơn vị`}
                value={form.TEN_DONVI}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    TEN_DONVI: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Mã đơn vị cha`}
                value={form.MA_DONVI_CHA ?? ""}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    MA_DONVI_CHA: event.currentTarget.value || null,
                  }))
                }
              />
              <TextInput
                label={t`Tên cấp`}
                value={form.LEVEL_NAME}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    LEVEL_NAME: event.currentTarget.value,
                  }))
                }
              />
              <Group justify="flex-end">
                <Button type="button" variant="outline" onClick={closeModal}>
                  {t`Hủy`}
                </Button>
                <Button type="submit">
                  {editingId === null ? t`Tạo` : t`Cập nhật`}
                </Button>
              </Group>
            </Stack>
          </form>
        </Modal>

        <CategoryLoadStatus loading={loading} error={error} />
        {mutationError ? <Text c="text-secondary">{mutationError}</Text> : null}

        <table className={cx(AdminS.ContentTable, CS.bordered, CS.rounded)}>
          <thead>
            <tr>
              <th>{t`Mã đơn vị`}</th>
              <th>{t`Tên đơn vị`}</th>
              <th>{t`Mã đơn vị cha`}</th>
              <th>{t`Tên cấp`}</th>
              <th>{t`Hành động`}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.MA_DONVI}</td>
                <td className={CS.textBold}>{row.TEN_DONVI}</td>
                <td>{row.MA_DONVI_CHA ?? "—"}</td>
                <td>{row.LEVEL_NAME}</td>
                <td>
                  <Group>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onEdit(row)}
                    >
                      {t`Sửa`}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => onDelete(row.id)}
                    >
                      {t`Xóa`}
                    </Button>
                  </Group>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Group justify="flex-end" mt="md">
          <PaginationControls
            page={currentPage}
            pageSize={PAGE_SIZE}
            itemsLength={rows.length}
            total={total}
            showTotal
            onPreviousPage={
              currentPage > 0 ? () => setPage((current) => current - 1) : null
            }
            onNextPage={
              (currentPage + 1) * PAGE_SIZE < total
                ? () => setPage((current) => current + 1)
                : null
            }
          />
        </Group>
      </SettingsSection>
    </SettingsPageWrapper>
  );
};
