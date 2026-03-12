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
import {
  Badge,
  Button,
  Group,
  Modal,
  Stack,
  Text,
  TextInput,
} from "metabase/ui";

import { CategoryLoadStatus } from "./CategoryLoadStatus";
import { CategorySearchFilter } from "./CategorySearchFilter";
import { requestJson } from "./api";
import { getMutationErrorMessage } from "./errors";
import { type EthnicityPayload, type EthnicityRow, PAGE_SIZE } from "./types";
import { useCategoryRows } from "./useCategoryRows";

const getEthnicityStatusColor = (status: EthnicityRow["status"]) => {
  return status === "active" ? "success" : "text-primary";
};

const getEthnicityStatusLabel = (status: EthnicityRow["status"]) => {
  return status === "active" ? t`Đang sử dụng` : t`Ngừng sử dụng`;
};

export const EthnicityCategoryPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const { rows, total, loading, error, reload } = useCategoryRows<EthnicityRow>(
    "/api/category/ethnicity",
    {
      query: searchQuery,
      limit: PAGE_SIZE,
      offset: page * PAGE_SIZE,
    },
  );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [form, setForm] = useState<EthnicityPayload>({
    code: "",
    name: "",
    status: "active",
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({ code: "", name: "", status: "active" });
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
          ? "/api/category/ethnicity"
          : `/api/category/ethnicity/${editingId}`,
        {
          method: editingId === null ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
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
      await requestJson(`/api/category/ethnicity/${id}`, {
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

  const onEdit = (row: EthnicityRow) => {
    setEditingId(row.id);
    setForm({ code: row.code, name: row.name, status: row.status });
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
    <SettingsPageWrapper title={t`Dân tộc`}>
      <SettingsSection>
        <Group justify="space-between" mb="md">
          <CategorySearchFilter
            onSearch={(value) => {
              setPage(0);
              setSearchQuery(value);
            }}
            placeholder={t`Tìm kiếm dân tộc...`}
          />
          <Button onClick={openCreateModal}>{t`Tạo mới`}</Button>
        </Group>

        <Modal
          opened={isModalOpen}
          onClose={closeModal}
          title={editingId === null ? t`Tạo dân tộc` : t`Cập nhật dân tộc`}
          padding="xl"
        >
          <form onSubmit={onSave}>
            <Stack>
              <TextInput
                label={t`Mã dân tộc`}
                value={form.code}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    code: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Tên dân tộc`}
                value={form.name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    name: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Trạng thái (active|inactive)`}
                value={form.status}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  if (value === "active" || value === "inactive") {
                    setForm((current) => ({ ...current, status: value }));
                  }
                }}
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
              <th>{t`Mã dân tộc`}</th>
              <th>{t`Tên dân tộc`}</th>
              <th>{t`Trạng thái`}</th>
              <th>{t`Hành động`}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{row.code}</td>
                <td className={CS.textBold}>{row.name}</td>
                <td>
                  <Badge color={getEthnicityStatusColor(row.status)}>
                    {getEthnicityStatusLabel(row.status)}
                  </Badge>
                </td>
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
