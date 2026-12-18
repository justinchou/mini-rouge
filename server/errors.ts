export class ApiError extends Error {
  constructor(
    message: string,
    public status = 422
  ) {
    super(message)
  }
}
export function check(value: unknown, message: string, status?: number): asserts value {
  if (!value) throw new ApiError(message, status)
}
