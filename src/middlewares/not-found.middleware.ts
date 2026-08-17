import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Route not found - ${req.originalUrl}`, 404));
};
