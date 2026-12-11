export interface PayslipEarnings {
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  gross: number;
}

export interface PayslipDeductions {
  pf: number;
  esi: number;
  pt: number;
  tds: number;
  totalDeductions: number;
}

export interface Payslip {
  employeeId: number;
  employeeName: string;
  email: string;
  designation: string;
  departmentId: number;
  departmentName: string;
  month: string;
  workingDays: number;
  paidDays: number;
  earnings: PayslipEarnings;
  deductions: PayslipDeductions;
  netPay: number;
}

export interface PayrollSummaryResponse {
  success: true;
  data: Payslip[];
}

export interface PayslipResponse {
  success: true;
  data: Payslip;
}

export interface SalaryStructure {
  id: number;
  employeeId: number;
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
}

export interface SalaryStructureResponse {
  success: true;
  data: SalaryStructure;
}

export interface UpdateSalaryStructurePayload {
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
}
