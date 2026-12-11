import { useState, useId } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@shared/components/Button';
import { Input } from '@shared/components/Input';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { useEmployees } from '@features/employees/hooks/useEmployees';
import type { AttendanceFormData } from '../types';
import { attendanceFormSchema, validateCheckOutBeforeCheckIn } from '../schemas';

// CONCEPT: AttendanceForm
// What it does: Clock-in/out create form. Employee, date, status, and optional
// check-in/check-out times. Validated client-side with Zod (instant feedback)
// and server-side with the backend attendanceSchema (security).
//
// Reference data: employee list comes from useEmployees — the same cached
// query the EmployeesPage uses, so opening this form costs nothing extra
// (staleTime 5 min, shared cache entry).

interface AttendanceFormProps {
  onSubmit: (data: AttendanceFormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function AttendanceForm({
  onSubmit,
  onCancel,
  isSubmitting = false
}: AttendanceFormProps) {
  const formId = useId();

  // Shared reference data — one cache entry, many consumers.
  const { data: employeesData, isLoading: employeesLoading } =
    useEmployees({ sort: 'name', order: 'asc' });
  const employees = employeesData?.data ?? [];

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<AttendanceFormData>({
    resolver: zodResolver(attendanceFormSchema),
    defaultValues: {
      employeeId: undefined as number | undefined,
      date: '',
      status: 'present' as const,
      checkIn: '',
      checkOut: ''
    },
    mode: 'onBlur'
  });

  const [crossFieldError, setCrossFieldError] = useState<string | null>(null);

  const handleFormSubmit = (data: AttendanceFormData) => {
    // Cross-field validation Zod can't express cleanly (compare two fields).
    const error = validateCheckOutBeforeCheckIn(data);
    setCrossFieldError(error);
    if (error) return;
    onSubmit(data);
  };

  return (
    <form
      onSubmit={handleSubmit(handleFormSubmit)}
      noValidate
      className="employee-form"
    >
      {crossFieldError && (
        <span className="err" role="alert">{crossFieldError}</span>
      )}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-employee`}>Employee *</label>
          <select
            id={`${formId}-employee`}
            {...register('employeeId', { valueAsNumber: true })}
            disabled={isSubmitting || employeesLoading}
            className="form-select"
            aria-invalid={!!errors.employeeId}
          >
            <option value="">Select employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name}
              </option>
            ))}
          </select>
          {errors.employeeId && (
            <span className="err" role="alert">{errors.employeeId.message}</span>
          )}
          {employeesLoading && (
            <span className="rbac-perm-desc">Loading employees…</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-date`}>Date *</label>
          <Input
            id={`${formId}-date`}
            type="date"
            {...register('date')}
            error={errors.date?.message}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-status`}>Status *</label>
          <select
            id={`${formId}-status`}
            {...register('status')}
            disabled={isSubmitting}
            className="form-select"
            aria-invalid={!!errors.status}
          >
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="half-day">Half-day</option>
          </select>
          {errors.status && <span className="err" role="alert">{errors.status.message}</span>}
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-checkin`}>Check In</label>
          <Input
            id={`${formId}-checkin`}
            type="time"
            {...register('checkIn')}
            error={errors.checkIn?.message}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-checkout`}>Check Out</label>
          <Input
            id={`${formId}-checkout`}
            type="time"
            {...register('checkOut')}
            error={errors.checkOut?.message}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button
          type="submit"
          loading={isSubmitting}
          disabled={isSubmitting}
        >
          {isSubmitting ? <> <LoadingSpinner size="sm" /> Recording…</> : 'Record Attendance'}
        </Button>
      </div>
    </form>
  );
}
