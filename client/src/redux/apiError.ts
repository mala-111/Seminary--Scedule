// The shape of an error thrown by axios (or any other error), used in the thunks' catch blocks
export type ApiError = {
  message?: string;
  response?: { data?: unknown };
};
