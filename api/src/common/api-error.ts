export type ApiErrorBody = {
  code: string
  message: string
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }

  toBody(): ApiErrorBody {
    return { code: this.code, message: this.message }
  }
}

export function notFound(message: string): ApiError {
  return new ApiError(404, 'NOT_FOUND', message)
}

export function badRequest(message: string): ApiError {
  return new ApiError(400, 'VALIDATION_ERROR', message)
}

export function forbidden(message: string): ApiError {
  return new ApiError(403, 'FORBIDDEN', message)
}
