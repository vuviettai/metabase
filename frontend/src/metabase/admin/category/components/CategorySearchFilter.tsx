import { type FormEvent, useState } from "react";

import { Icon, Input, TextInput } from "metabase/ui";

export const CategorySearchFilter = ({
  onSearch,
  placeholder,
}: {
  onSearch: (value: string) => void;
  placeholder: string;
}) => {
  const [value, setValue] = useState("");

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(value);
  };

  return (
    <form onSubmit={onSubmit}>
      <TextInput
        w="24rem"
        fz="sm"
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        leftSection={<Icon c="text-secondary" name="search" size={16} />}
        rightSectionPointerEvents="all"
        rightSection={
          value === "" ? (
            <div />
          ) : (
            <Input.ClearButton
              c="text-secondary"
              onClick={() => {
                setValue("");
                onSearch("");
              }}
            />
          )
        }
      />
    </form>
  );
};
