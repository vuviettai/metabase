export type AdministrativeCategoryRow = {
  id: number;
  MA_TINH_THANH_BNV: string;
  TEN_TINH_THANH: string;
  MA_TINH_THANH_TMS: string;
  MA_PHUONG_XA: string;
  TEN_PHUONG_XA: string;
};

export type TreeUnitRow = {
  id: number;
  MA_DONVI: string;
  TEN_DONVI: string;
  MA_DONVI_CHA: string | null;
  LEVEL_NAME: string;
};

export type EthnicityRow = {
  id: number;
  code: string;
  name: string;
  status: "active" | "inactive";
};

export type AdministrativeUnitPayload = {
  MA_TINH_THANH_BNV: string;
  TEN_TINH_THANH: string;
  MA_PHUONG_XA: string;
  TEN_PHUONG_XA: string;
};

export type TreeUnitPayload = Omit<TreeUnitRow, "id">;
export type EthnicityPayload = Omit<EthnicityRow, "id">;

export type FetchState<T> = {
  rows: T[];
  total: number;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
};

export type PaginatedResponse<T> = {
  data: T[];
  total: number;
  limit: number;
  offset: number;
};

export const PAGE_SIZE = 10;
