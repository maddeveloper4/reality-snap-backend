import { Request, Response } from 'express';
import { getAuditLogsController } from '../../src/modules/admin/admin.controller';
import { AdminService } from '../../src/modules/admin/admin.service';

jest.mock('../../src/modules/admin/admin.service');

describe('Unit: AdminController getAuditLogsController', () => {
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;
  let jsonMock: jest.Mock;
  let statusMock: jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    jsonMock = jest.fn();
    statusMock = jest.fn().mockReturnValue({ json: jsonMock });
    mockRes = {
      status: statusMock,
      json: jsonMock,
    };
  });

  it('should parse query parameters (action, target, page, limit) and return audit logs', async () => {
    mockReq = {
      query: {
        action: 'update',
        target: 'users',
        page: '2',
        limit: '15',
      },
    };

    const mockServiceResult = {
      logs: [
        {
          _id: 'log1',
          action: 'UPDATE_ENTITY_USERS',
          targetModel: 'Users',
          targetId: 'user123',
          admin: { name: 'Admin User' },
        },
      ],
      meta: {
        page: 2,
        limit: 15,
        total: 1,
        totalPages: 1,
      },
    };

    (AdminService.getAuditLogs as jest.Mock).mockResolvedValue(mockServiceResult);

    await getAuditLogsController(mockReq as Request, mockRes as Response, jest.fn());

    expect(AdminService.getAuditLogs).toHaveBeenCalledWith({
      page: 2,
      limit: 15,
      skip: 15,
      action: 'update',
      target: 'users',
      userId: undefined,
      startDate: undefined,
      endDate: undefined,
      search: undefined,
    });

    expect(statusMock).toHaveBeenCalledWith(200);
    expect(jsonMock).toHaveBeenCalledWith(
      expect.objectContaining({
        success: true,
        message: 'Audit logs retrieved',
        data: mockServiceResult.logs,
        meta: mockServiceResult.meta,
      })
    );
  });

  it('should handle empty filters gracefully without crashing', async () => {
    mockReq = {
      query: {
        action: '',
        target: '',
      },
    };

    const mockServiceResult = {
      logs: [],
      meta: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
      },
    };

    (AdminService.getAuditLogs as jest.Mock).mockResolvedValue(mockServiceResult);

    await getAuditLogsController(mockReq as Request, mockRes as Response, jest.fn());

    expect(AdminService.getAuditLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        page: 1,
        limit: 20,
        skip: 0,
        action: '',
        target: '',
      })
    );
    expect(statusMock).toHaveBeenCalledWith(200);
  });
});
