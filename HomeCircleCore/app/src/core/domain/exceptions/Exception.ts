export default class Exception extends Error {
  readonly statusCode: number;

  readonly code: string;

  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown);
  constructor(message?: string);
  constructor(
    statusCodeOrMessage: number | string = 'Exception',
    code = 'internal_error',
    message = 'Exception',
    details?: unknown
  ) {
    if (typeof statusCodeOrMessage === 'number') {
      super(message);
      this.statusCode = statusCodeOrMessage;
      this.code = code;
      this.details = details;
      return;
    }

    super(statusCodeOrMessage);
    this.statusCode = 500;
    this.code = 'internal_error';
    this.details = undefined;
  }
}
