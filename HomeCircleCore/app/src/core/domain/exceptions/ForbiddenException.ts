import Exception from './Exception';

export default class ForbiddenException extends Exception {
  constructor(message = 'You do not have access to this resource.') {
    super(403, 'forbidden', message);
  }
}
