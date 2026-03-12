import { t } from "ttag";

export type ApiErrorPayload = {
  message?: string;
  errors?: Record<string, string[] | string>;
  "specific-errors"?: Record<string, string[] | string>;
};

export const getLoadErrorMessage = () => t`Cannot load category data.`;

export const getDefaultMutationErrorMessage = () =>
  t`Cannot save category data.`;

const normalizeErrorMessages = (
  messages: unknown,
  fallback: string,
): string[] => {
  if (Array.isArray(messages)) {
    return messages
      .filter((message): message is string => typeof message === "string")
      .map((message) => message.trim())
      .filter(Boolean);
  }

  if (typeof messages === "string") {
    const normalizedMessage = messages.trim();
    return normalizedMessage ? [normalizedMessage] : [];
  }

  return fallback ? [fallback] : [];
};

export const formatErrorPayload = (payload: ApiErrorPayload): string => {
  const defaultMutationErrorMessage = getDefaultMutationErrorMessage();
  const specificErrors = payload["specific-errors"];
  const errors = specificErrors ?? payload.errors;

  if (errors && typeof errors === "object") {
    const fieldErrors = Object.entries(errors).flatMap(([, messages]) =>
      normalizeErrorMessages(messages, defaultMutationErrorMessage),
    );

    if (fieldErrors.length > 1) {
      const hasOnlyMissingRequiredKeys = fieldErrors.every((message) =>
        message.toLowerCase().includes("missing required key"),
      );

      if (hasOnlyMissingRequiredKeys) {
        return t`Please fill in all required fields.`;
      }
    }

    if (fieldErrors[0]) {
      return fieldErrors[0];
    }
  }

  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message.trim();
  }

  return defaultMutationErrorMessage;
};

export const getMutationErrorMessage = (error: unknown) => {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return getDefaultMutationErrorMessage();
};
