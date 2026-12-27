import Exception from './Exception';

export default class UnauthorizedException extends Exception {
  constructor(message = 'Authentication is required.') {
    super(401, 'unauthorized', message);
  }
}
