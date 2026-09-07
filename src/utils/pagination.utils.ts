import { PaginationMeta } from './api-response.utils';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Safely parses and sanitizes page and limit parameters.
 * - Prevents negative or zero page values (which cause negative skip query errors)
 * - Enforces minimum and maximum bounds on limit (preventing unbounded limit(0) queries or DoS)
 */
export const parsePaginationParams = (
  query: Record<string, any> = {},
  defaultLimit: number = 10,
  maxLimit: number = 100
): PaginationParams => {
  const rawPage = query.page !== undefined ? Number(query.page) : 1;
  const rawLimit = query.limit !== undefined ? Number(query.limit) : defaultLimit;

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(maxLimit, Math.floor(rawLimit))
      : defaultLimit;

  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Builds standard PaginationMeta contract for API responses.
 */
export const buildPaginationMeta = (
  page: number,
  limit: number,
  total: number
): PaginationMeta => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / Math.max(1, limit)) || 0,
  };
};

/**
 * Ensures a deterministic tie-breaker (e.g. `_id: -1`) is applied to sort specifications.
 * Prevents pagination drift / duplicate records across pages when sorting on non-unique fields.
 */
export const buildDeterministicSort = (
  sortOptions?: Record<string, any> | null,
  tieBreaker: Record<string, any> = { _id: -1 }
): Record<string, any> => {
  if (!sortOptions || Object.keys(sortOptions).length === 0) {
    return { ...tieBreaker };
  }

  const hasTieBreaker = Object.keys(sortOptions).some((k) => k === '_id' || k.endsWith('._id'));
  if (hasTieBreaker) {
    return sortOptions;
  }

  return { ...sortOptions, ...tieBreaker };
};
