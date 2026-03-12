import cx from "classnames";
import { t } from "ttag";

import {
  SettingsPageWrapper,
  SettingsSection,
} from "metabase/admin/components/SettingsSection";
import AdminS from "metabase/css/admin.module.css";
import CS from "metabase/css/core/index.css";
import { Badge, Button, Icon, Text } from "metabase/ui";

type DataSourceStatus = "active" | "inactive";

type DataSource = {
  id: number;
  name: string;
  type: string;
  status: DataSourceStatus;
  connection: string;
  total: string;
  valid: string;
  invalid: string;
  created: string;
};

const getDataSources = (): DataSource[] => [
  {
    id: 1,
    name: t`Social assistance facilities`,
    type: "API",
    status: "active",
    connection: "/api/cstgxh",
    total: "259,000",
    valid: "85,000",
    invalid: "840,000",
    created: "10/09/2025 13:01:01",
  },
  {
    id: 2,
    name: t`Social assistance beneficiaries`,
    type: "API",
    status: "inactive",
    connection: "",
    total: "143,000",
    valid: "733,000",
    invalid: "922,000",
    created: "",
  },
  {
    id: 3,
    name: t`People with disabilities`,
    type: "API",
    status: "active",
    connection: "",
    total: "597,000",
    valid: "685,000",
    invalid: "312,000",
    created: "",
  },
];

const getStatusLabel = (status: DataSourceStatus) =>
  status === "active" ? t`Active` : t`Inactive`;

const getStatusColor = (status: DataSourceStatus) =>
  status === "active" ? "success" : "text-primary";

export const DataSourceApp = () => {
  const dataSources = getDataSources();

  return (
    <SettingsPageWrapper title={t`DataSource`}>
      <SettingsSection>
        <table className={cx(AdminS.ContentTable, CS.bordered, CS.rounded)}>
          <thead>
            <tr>
              <th>{t`No.`}</th>
              <th>{t`Data name`}</th>
              <th>{t`Type`}</th>
              <th>{t`Status`}</th>
              <th>{t`Connection string`}</th>
              <th>{t`Total records`}</th>
              <th>{t`Valid`}</th>
              <th>{t`Invalid`}</th>
              <th>{t`Created at`}</th>
              <th>{t`Action`}</th>
            </tr>
          </thead>
          <tbody>
            {dataSources.map((dataSource, index) => (
              <tr key={dataSource.id}>
                <td>{index + 1}</td>
                <td className={CS.textBold}>{dataSource.name}</td>
                <td>{dataSource.type}</td>
                <td>
                  <Badge color={getStatusColor(dataSource.status)}>
                    {getStatusLabel(dataSource.status)}
                  </Badge>
                </td>
                <td>
                  {dataSource.connection ? (
                    <Text c="brand">{dataSource.connection}</Text>
                  ) : (
                    <Text c="text-secondary">—</Text>
                  )}
                </td>
                <td>{dataSource.total}</td>
                <td>{dataSource.valid}</td>
                <td>{dataSource.invalid}</td>
                <td>{dataSource.created || "—"}</td>
                <td>
                  <Button
                    variant="subtle"
                    p={0}
                    aria-label={t`View data source`}
                  >
                    <Icon name="eye" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </SettingsSection>
    </SettingsPageWrapper>
  );
};
