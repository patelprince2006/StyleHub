import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface WrappedResponse<T> {
  data: T;
  message?: string;
  meta?: Record<string, unknown>;
}

function isWrappedResponse<T>(value: unknown): value is WrappedResponse<T> {
  if (typeof value !== 'object' || value === null || !('data' in value)) {
    return false;
  }
  const keys = Object.keys(value);
  return keys.every((k) => k === 'data' || k === 'message' || k === 'meta');
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, unknown> {
  intercept(_context: ExecutionContext, next: CallHandler<T>): Observable<unknown> {
    return next.handle().pipe(
      map((payload) => {
        if (
          typeof payload === 'object' &&
          payload !== null &&
          'success' in payload &&
          'timestamp' in payload
        ) {
          return payload;
        }

        if (isWrappedResponse<T>(payload)) {
          return {
            success: true,
            ...(payload.message ? { message: payload.message } : {}),
            data: payload.data,
            ...(payload.meta ? { meta: payload.meta } : {}),
            timestamp: new Date().toISOString(),
          };
        }

        return {
          success: true,
          data: payload,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
