import Exception from './Exception';

export default class BadRequestException extends Exception {
  constructor(message: string, details?: unknown) {
    super(400, 'bad_request', message, details);
  }
}
