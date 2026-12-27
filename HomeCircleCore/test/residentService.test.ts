import { badRequest } from '../app/src/core/errors/appError';
import { validateMembershipDates } from '../app/src/modules/resident/infrastructure/ResidentService';

describe('validateMembershipDates', () => {
  it('accepts a valid bounded membership window', () => {
    expect(() => validateMembershipDates('2026-01-01T00:00:00.000Z', '2026-12-31T00:00:00.000Z')).not.toThrow();
  });

  it('rejects an end date earlier than the start date', () => {
    expect(() => validateMembershipDates('2026-12-31T00:00:00.000Z', '2026-01-01T00:00:00.000Z')).toThrow(
      badRequest('endsAt cannot be earlier than startsAt.').message
    );
  });
});
