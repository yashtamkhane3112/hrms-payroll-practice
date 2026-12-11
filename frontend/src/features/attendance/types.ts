// CONCEPT: Attendance Feature Types
// What it does: Describes the shapes returned by /api/attendance and the form
// data for clocking attendance.
//
// Backend record shape (enriched by the server):
//   { id, employeeId, date, status, checkIn?, checkOut?, employeeName, hours }
// Create body: { employeeId, date, status, checkIn?, checkOut? }
//
// We hand-write the interface for the server record (it's read-only from the
// client's perspective) and a separate form type for the create form.

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'half-day';
  checkIn?: string; // HH:MM
  checkOut?: string; // HH:MM
  employeeName: string; // enriched by server
  hours: number; // computed by server
}

export type AttendanceStatus = AttendanceRecord['status'];

export interface AttendanceListResponse {
  success: true;
  data: AttendanceRecord[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AttendanceResponse {
  success: true;
  data: AttendanceRecord;
}

// Create payload (matches the backend attendanceSchema, minus server-assigned id)
export interface AttendanceFormData {
  employeeId: number;
  date: string;
  status: AttendanceStatus;
  checkIn?: string;
  checkOut?: string;
}

// Query params for the list endpoint (mirrors backend querySchema)
export interface AttendanceQueryParams {
  employeeId?: number;
  status?: AttendanceStatus;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sort?: 'date' | 'employeeId' | 'status';
  order?: 'asc' | 'desc';
}
