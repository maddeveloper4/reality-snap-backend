import { Response } from 'express';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data?: T,
  meta?: PaginationMeta,
  extra?: Record<string, any>,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    meta,
    ...(extra || {}),
  });
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: any,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};
