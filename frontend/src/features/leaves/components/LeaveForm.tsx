import { useState, useId, useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@shared/components/Button';
import { Input } from '@shared/components/Input';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import { useEmployees } from '@features/employees/hooks/useEmployees';
import type { LeaveFormData } from '../types';
import { leaveFormSchema, validateLeaveDates } from '../schemas';

// CONCEPT: LeaveForm
// What it does: Leave application form — employee, type, start/end dates,
// reason. Client-side Zod validation (instant feedback) + server-side
// leaveSchema validation (security), including the endDate >= startDate
// cross-field rule.
//
// Reference data: employee list from useEmployees (shared cache, same as the
// EmployeesPage — opening this form costs nothing extra).

interface LeaveFormProps {
  onSubmit: (data: LeaveFormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function LeaveForm({ onSubmit, onCancel, isSubmitting = false }: LeaveFormProps) {
  const formId = useId();

  const { data: employeesData, isLoading: employeesLoading } =
    useEmployees({ sort: 'name', order: 'asc' });
  const employees = useMemo(() => employeesData?.data ?? [], [employeesData]);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors }
  } = useForm<LeaveFormData>({
    resolver: zodResolver(leaveFormSchema),
    defaultValues: {
      employeeId: undefined as number | undefined,
      type: 'Casual' as const,
      startDate: '',
      endDate: '',
      reason: ''
    },
    mode: 'onBlur'
  });

  const [datesError, setDatesError] = useState<string | null>(null);

  // Own-scoped users (e.g. employee role with employee:view:own) get back
  // exactly one employee from the scoped list — themselves. Pre-select that
  // employee so applying is one step; the backend forged-identity guard
  // still enforces employeeId === caller's own record on submit.
  useEffect(() => {
    if (employees.length === 1 && employees[0].id != null && !getValues('employeeId')) {
      setValue('employeeId', employees[0].id);
    }
  }, [employees, getValues, setValue]);

  const handleFormSubmit = (data: LeaveFormData) => {
    const error = validateLeaveDates(data);
    setDatesError(error);
    if (error) return;
    onSubmit(data);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="employee-form">
      {datesError && <span className="err" role="alert">{datesError}</span>}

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
            {employees.map(emp => (
              <option key={emp.id} value={emp.id}>{emp.name}</option>
            ))}
          </select>
          {errors.employeeId && <span className="err" role="alert">{errors.employeeId.message}</span>}
          {employeesLoading && <span className="rbac-perm-desc">Loading employees…</span>}
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-type`}>Leave Type *</label>
          <select
            id={`${formId}-type`}
            {...register('type')}
            disabled={isSubmitting}
            className="form-select"
          >
            <option value="Casual">Casual</option>
            <option value="Sick">Sick</option>
            <option value="Earned">Earned</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-startDate`}>Start Date *</label>
          <Input
            id={`${formId}-startDate`}
            type="date"
            {...register('startDate')}
            error={errors.startDate?.message}
            disabled={isSubmitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-endDate`}>End Date *</label>
          <Input
            id={`${formId}-endDate`}
            type="date"
            {...register('endDate')}
            error={errors.endDate?.message}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor={`${formId}-reason`}>Reason *</label>
        <textarea
          id={`${formId}-reason`}
          {...register('reason')}
          rows={3}
          disabled={isSubmitting}
          className={`form-input form-textarea${errors.reason ? ' input-invalid' : ''}`}
          aria-invalid={!!errors.reason}
          placeholder="Why are you applying for leave?"
        />
        {errors.reason && <span className="err" role="alert">{errors.reason.message}</span>}
      </div>

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting} disabled={isSubmitting}>
          {isSubmitting ? <> <LoadingSpinner size="sm" /> Applying…</> : 'Apply for Leave'}
        </Button>
      </div>
    </form>
  );
}
