import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useId } from 'react';
import { Button } from '@shared/components/Button';
import { Input } from '@shared/components/Input';
import { LoadingSpinner } from '@shared/components/LoadingSpinner';
import type { EmployeeFormData, EmployeeRHFValueData } from '../schemas';
import { employeeRHFValueSchema } from '../schemas';
import { useDepartments } from '@features/departments/hooks/useDepartments';

// CONCEPT: Employee Form with React Hook Form + Zod
// What it does: Handles employee create/edit with dynamic skills array.
// Why we use RHF: Performant (uncontrolled), built-in validation, great DX.
// Why we use Zod: Schema validation shared with server; type-safe forms.
// Why useFieldArray: Handles dynamic arrays (skills) with proper React keys.

interface EmployeeFormProps {
  initialData?: EmployeeFormData;
  onSubmit: (data: EmployeeFormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  submitLabel?: string;
}

export function EmployeeForm({ initialData, onSubmit, onCancel, isSubmitting, submitLabel = 'Save' }: EmployeeFormProps) {
  const formId = useId();

  // CONCEPT: Shared Reference Data via One Cache Entry
  // What it does: Fetches the department list from the API instead of using a
  // hardcoded array.
  // Why we use it: The old DEPARTMENTS const duplicated data that really lives
  // on the server. If someone adds "Marketing" there, this <select> would never
  // know. Now the list is real server state, cached by TanStack Query with the
  // SAME query key the DepartmentsPage uses — one fetch, many consumers.
  // staleTime is 10 minutes inside the hook, so switching pages costs nothing.
  const { data: departmentsData } = useDepartments({ sort: 'id', order: 'asc' });
  const departments = departmentsData?.data ?? [];

  // CONCEPT: useForm with Zod resolver
  // What it does: Creates form controller with schema validation.
  // Why we use it: 
  //   - resolver: zodResolver connects Zod schema to RHF
  //   - defaultValues: Pre-populates form (for edit mode)
  //   - mode: 'onBlur' validates on field blur (better UX than onChange)
  //   - TypeScript infers form types from Zod schema
  const {
    register,
    handleSubmit,
    control,
    formState: { errors }
  } = useForm<EmployeeRHFValueData>({
    resolver: zodResolver(employeeRHFValueSchema),
    defaultValues: initialData
      ? { ...initialData, skills: initialData.skills.map((value) => ({ value })) }
      : {
          name: '',
          email: '',
          phone: '',
          departmentId: undefined,
          designation: '',
          joiningDate: '',
          status: 'active',
          skills: [{ value: '' }]
        },
    mode: 'onBlur'
  });

  // CONCEPT: useFieldArray for Dynamic Skills
  // What it does: Manages dynamic array field (skills) with proper keys.
  // Why we use it: 
  //   - fields: Array of { id, value } objects with stable unique IDs
  //   - append/remove: Immutable operations that trigger re-render
  //   - Renders each skill as controlled input with unique key
  const { fields, append, remove } = useFieldArray({ control, name: 'skills' });

  // Watch skills for derived count. useWatch is the memoization-safe
  // subscription API (watch() opts the component out of React Compiler).
  const skills = useWatch({ control, name: 'skills' });
  const skillsCount = skills?.length || 0;

  function handleFormSubmit(data: EmployeeRHFValueData) {
    // Flatten the RHF row objects back to the domain shape and drop blanks.
    const cleanData: EmployeeFormData = {
      ...data,
      skills: data.skills.map((row) => row.value.trim()).filter(Boolean)
    };
    onSubmit(cleanData);
  }

  function addSkill() {
    append({ value: '' });
  }

  function removeSkill(index: number) {
    remove(index);
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="employee-form">
      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-name`}>Name *</label>
          <Input
            id={`${formId}-name`}
            type="text"
            placeholder="Full name"
            {...register('name')}
            error={errors.name?.message}
            disabled={isSubmitting}
            autoComplete="name"
          />
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-email`}>Email *</label>
          <Input
            id={`${formId}-email`}
            type="email"
            placeholder="user@example.com"
            {...register('email')}
            error={errors.email?.message}
            disabled={isSubmitting}
            autoComplete="email"
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-phone`}>Phone</label>
          <Input
            id={`${formId}-phone`}
            type="tel"
            placeholder="+1 555 000 0000"
            {...register('phone')}
            error={errors.phone?.message}
            disabled={isSubmitting}
            autoComplete="tel"
          />
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-department`}>Department *</label>
          <select
            id={`${formId}-department`}
            {...register('departmentId', { valueAsNumber: true })}
            disabled={isSubmitting}
            className="form-select"
          >
            <option value="">Select department</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
          {errors.departmentId && <span className="err">{errors.departmentId.message}</span>}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor={`${formId}-designation`}>Designation *</label>
          <Input
            id={`${formId}-designation`}
            type="text"
            placeholder="Job title"
            {...register('designation')}
            error={errors.designation?.message}
            disabled={isSubmitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor={`${formId}-joiningDate`}>Joining Date *</label>
          <Input
            id={`${formId}-joiningDate`}
            type="date"
            {...register('joiningDate')}
            error={errors.joiningDate?.message}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor={`${formId}-status`}>Status</label>
        <select
          id={`${formId}-status`}
          {...register('status')}
          disabled={isSubmitting}
          className="form-select"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Skills Section */}
      <fieldset className="skills-fieldset">
        <legend>
          Skills
          <span className="skills-count">({skillsCount})</span>
        </legend>
        
        {fields.map((field, index) => (
          <div key={field.id} className="skill-row">
            <Input
              id={`${formId}-skill-${index}`}
              type="text"
              placeholder="e.g., React, TypeScript"
              {...register(`skills.${index}.value`)}
              error={errors.skills?.[index]?.value?.message}
              disabled={isSubmitting}
            />
            <button
              type="button"
              className="btn-remove-skill"
              onClick={() => removeSkill(index)}
              disabled={isSubmitting}
              aria-label="Remove skill"
            >
              ×
            </button>
          </div>
        ))}

        {fields.length === 0 && (
          <p className="muted">No skills added yet. Click "Add Skill" to add one.</p>
        )}

        <Button type="button" variant="ghost" size="sm" onClick={addSkill} disabled={isSubmitting}>
          + Add Skill
        </Button>
      </fieldset>

      <div className="form-actions">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {isSubmitting ? (
            <> <LoadingSpinner size="sm" /> Saving... </>
          ) : (
            submitLabel
          )}
        </Button>
      </div>
    </form>
  );
}