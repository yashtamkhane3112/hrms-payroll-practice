// CONCEPT: Leaves Feature Types
// What it does: Describes shapes returned by /api/leaves and the form data
// for applying for / approving leave.
//
// Server record shape (enriched):
//   { id, employeeId, type, startDate, endDate, reason, status, employeeName }
// Create body: { employeeId, type, startDate, endDate, reason }
// Approve/reject body: { status: 'approved' | 'rejected' }
// Default status on create: 'pending' (set by server)

export interface LeaveRecord {
  id: number;
  employeeId: number;
  type: 'Casual' | 'Sick' | 'Earned';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  employeeName: string; // enriched by server
}

export type LeaveType = LeaveRecord['type'];
export type LeaveStatus = LeaveRecord['status'];

export interface LeaveListResponse {
  success: true;
  data: LeaveRecord[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface LeaveResponse {
  success: true;
  data: LeaveRecord;
}

export interface LeaveFormData {
  employeeId: number;
  type: LeaveType;
  startDate: string;
  endDate: string;
  reason: string;
}

export interface LeaveQueryParams {
  employeeId?: number;
  status?: LeaveStatus;
  type?: LeaveType;
  page?: number;
  limit?: number;
  sort?: 'startDate' | 'employeeId' | 'type' | 'status';
  order?: 'asc' | 'desc';
}
