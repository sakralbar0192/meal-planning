import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common'
import type { Response } from 'express'
import { ApiError, type ApiErrorBody } from './api-error'

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>()
    const body = toErrorBody(exception)
    response
      .status(body.status)
      .json({ code: body.code, message: body.message } satisfies ApiErrorBody)
  }
}

function toErrorBody(exception: unknown): ApiErrorBody & { status: number } {
  if (exception instanceof ApiError) {
    return { status: exception.status, ...exception.toBody() }
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus()
    const payload = exception.getResponse()
    if (typeof payload === 'string') {
      return { status, code: httpCode(status), message: payload }
    }
    if (payload && typeof payload === 'object') {
      const record = payload as Record<string, unknown>
      const message = firstMessage(record.message) ?? exception.message
      const code = typeof record.code === 'string' ? record.code : httpCode(status)
      return { status, code, message }
    }
    return { status, code: httpCode(status), message: exception.message }
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: 'INTERNAL_ERROR',
    message: 'Внутренняя ошибка сервера',
  }
}

function httpCode(status: number): string {
  if (status === 400) return 'VALIDATION_ERROR'
  if (status === 403) return 'FORBIDDEN'
  if (status === 404) return 'NOT_FOUND'
  if (status === 409) return 'CONFLICT'
  return 'HTTP_ERROR'
}

function firstMessage(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim() !== '') return value
  if (Array.isArray(value)) {
    const first = value.find((item) => typeof item === 'string' && item.trim() !== '')
    return typeof first === 'string' ? first : undefined
  }
  return undefined
}
