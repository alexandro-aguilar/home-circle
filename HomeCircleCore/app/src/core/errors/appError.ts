import BadRequestException from '../domain/exceptions/BadRequestException';
import Exception from '../domain/exceptions/Exception';
import ForbiddenException from '../domain/exceptions/ForbiddenException';
import NotFoundException from '../domain/exceptions/NotFoundException';
import UnauthorizedException from '../domain/exceptions/UnauthorizedException';

export function badRequest(message = 'The request is invalid.', details?: unknown): BadRequestException {
  return new BadRequestException(message, details);
}

export function unauthorized(message = 'Authentication is required.'): UnauthorizedException {
  return new UnauthorizedException(message);
}

export function forbidden(message = 'You do not have access to this resource.'): ForbiddenException {
  return new ForbiddenException(message);
}

export function notFound(message = 'The requested resource was not found.'): NotFoundException {
  return new NotFoundException(message);
}

export function conflict(message: string, details?: unknown): Exception {
  return new Exception(409, 'conflict', message, details);
}

export function dependencyFailure(message: string, details?: unknown): Exception {
  return new Exception(503, 'dependency_failure', message, details);
}
