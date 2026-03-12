import cx from "classnames";
import type React from "react";
import { useMemo, useState } from "react";
import { t } from "ttag";

import {
  SettingsPageWrapper,
  SettingsSection,
} from "metabase/admin/components/SettingsSection";
import { Table as CommonTable } from "metabase/common/components/Table";
import AdminS from "metabase/css/admin.module.css";
import CS from "metabase/css/core/index.css";
import {
  Accordion,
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
import type {
  AdministrativeCategoryRow,
  AdministrativeUnitPayload,
} from "./types";
import { useCategoryRows } from "./useCategoryRows";

const ADMINISTRATIVE_UNIT_LIMIT = 5000;

const readRowValue = (
  row: Record<string, unknown>,
  ...keys: string[]
): string => {
  for (const key of keys) {
    const value = row[key];

    if (typeof value === "string") {
      return value;
    }

    if (typeof value === "number") {
      return String(value);
    }
  }

  return "";
};

const normalizeAdministrativeRow = (
  row: AdministrativeCategoryRow,
): AdministrativeCategoryRow => {
  const rawRow = row as unknown as Record<string, unknown>;

  return {
    id: Number(rawRow.id ?? rawRow.ID ?? 0),
    MA_TINH_THANH_BNV: readRowValue(rawRow, "ma_tinh_thanh_bnv"),
    TEN_TINH_THANH: readRowValue(rawRow, "ten_tinh_thanh"),
    MA_TINH_THANH_TMS: readRowValue(rawRow, "ma_tinh_thanh_tms"),
    MA_PHUONG_XA: readRowValue(rawRow, "ma_phuong_xa"),
    TEN_PHUONG_XA: readRowValue(rawRow, "ten_phuong_xa"),
  };
};

type ProvinceTreeNode = {
  key: string;
  provinceCode: string;
  provinceName: string;
  wards: AdministrativeCategoryRow[];
};

export const AdministrativeCategoryPage = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProvinceKey, setSelectedProvinceKey] = useState<string | null>(
    null,
  );
  const { rows, loading, error, reload } =
    useCategoryRows<AdministrativeCategoryRow>(
      "/api/category/administrative-unit",
      {
        query: searchQuery,
        limit: ADMINISTRATIVE_UNIT_LIMIT,
        offset: 0,
      },
    );
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const [form, setForm] = useState<AdministrativeUnitPayload>({
    MA_TINH_THANH_BNV: "",
    TEN_TINH_THANH: "",
    MA_PHUONG_XA: "",
    TEN_PHUONG_XA: "",
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      MA_TINH_THANH_BNV: "",
      TEN_TINH_THANH: "",
      MA_PHUONG_XA: "",
      TEN_PHUONG_XA: "",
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
          ? "/api/category/administrative-unit"
          : `/api/category/administrative-unit/${editingId}`,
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
      await requestJson(`/api/category/administrative-unit/${id}`, {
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

  const onEdit = (row: AdministrativeCategoryRow) => {
    setEditingId(row.id);
    setForm({
      MA_TINH_THANH_BNV: row.MA_TINH_THANH_BNV,
      TEN_TINH_THANH: row.TEN_TINH_THANH,
      MA_PHUONG_XA: row.MA_PHUONG_XA,
      TEN_PHUONG_XA: row.TEN_PHUONG_XA,
    });
    setIsModalOpen(true);
  };

  const normalizedRows = useMemo(
    () => rows.map(normalizeAdministrativeRow),
    [rows],
  );
  const provinceTree = useMemo(() => {
    const grouped = new Map<string, ProvinceTreeNode>();

    normalizedRows.forEach((row) => {
      const provinceCode = row.MA_TINH_THANH_BNV;
      const provinceName = row.TEN_TINH_THANH;
      const key = provinceCode || provinceName;
      const existing = grouped.get(key);

      if (existing) {
        if (!existing.provinceName && provinceName) {
          existing.provinceName = provinceName;
        }
        existing.wards.push(row);
        return;
      }

      grouped.set(key, {
        key,
        provinceCode,
        provinceName,
        wards: [row],
      });
    });

    return Array.from(grouped.values());
  }, [normalizedRows]);

  return (
    <SettingsPageWrapper title={t`Đơn vị hành chính`}>
      <SettingsSection>
        <Text c="text-secondary" mb="md">
          {t`Danh mục gồm 2 cấp: Tỉnh thành và Phường xã.`}
        </Text>
        <Group justify="space-between" mb="md">
          <CategorySearchFilter
            onSearch={setSearchQuery}
            placeholder={t`Tìm kiếm đơn vị hành chính...`}
          />
          <Button onClick={openCreateModal}>{t`Tạo mới`}</Button>
        </Group>

        <Modal
          opened={isModalOpen}
          onClose={closeModal}
          title={
            editingId === null
              ? t`Tạo đơn vị hành chính`
              : t`Cập nhật đơn vị hành chính`
          }
          padding="xl"
        >
          <form onSubmit={onSave}>
            <Stack>
              <TextInput
                label={t`Mã tỉnh thành BNV`}
                value={form.MA_TINH_THANH_BNV}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    MA_TINH_THANH_BNV: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Tên tỉnh thành`}
                value={form.TEN_TINH_THANH}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    TEN_TINH_THANH: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Mã phường xã`}
                value={form.MA_PHUONG_XA}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    MA_PHUONG_XA: event.currentTarget.value,
                  }))
                }
              />
              <TextInput
                label={t`Tên phường xã`}
                value={form.TEN_PHUONG_XA}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    TEN_PHUONG_XA: event.currentTarget.value,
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

        <Accordion
          value={selectedProvinceKey}
          onChange={setSelectedProvinceKey}
          mb="md"
        >
          {provinceTree.map((province) => (
            <Accordion.Item key={province.key} value={province.key}>
              <Accordion.Control>
                <Group justify="space-between" w="100%">
                  <Text fw={700}>
                    {province.provinceCode} - {province.provinceName}
                  </Text>
                </Group>
              </Accordion.Control>
              <Accordion.Panel>
                <CommonTable
                  className={cx(AdminS.ContentTable, CS.bordered, CS.rounded)}
                  columns={[
                    {
                      name: t`Mã phường xã`,
                      key: "MA_PHUONG_XA",
                      sortable: false,
                    },
                    {
                      name: t`Tên phường xã`,
                      key: "TEN_PHUONG_XA",
                      sortable: false,
                    },
                    { name: t`Hành động`, key: "actions", sortable: false },
                  ]}
                  rows={province.wards}
                  rowRenderer={(row) => (
                    <tr key={row.id}>
                      <td>{row.MA_PHUONG_XA}</td>
                      <td>{row.TEN_PHUONG_XA}</td>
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
                  )}
                />
              </Accordion.Panel>
            </Accordion.Item>
          ))}
        </Accordion>
      </SettingsSection>
    </SettingsPageWrapper>
  );
};
