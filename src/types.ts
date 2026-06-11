/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type LoanCategory = "وام بانکی" | "خرید اقساطی" | "قرض‌الحسنه" | "اجاره مسکن" | "خرید خودرو" | "سایر";

export interface IndividualInstallment {
  id: string; // unique ID
  loanId: string; // reference to parent loan
  index: number; // e.g., 1st installment, 2nd installment
  dueDate: string; // Shamsi date YYYY/MM/DD
  amount: number; // calculated cost for this installment
  paidAmount: number; // how much has been paid so far (for partial payments)
  paymentDate?: string; // Shamsi date when paid/partially paid
  notes?: string;
}

export interface LoanPlan {
  id: string;
  title: string;
  category: LoanCategory;
  totalAmount: number;
  installmentsCount: number;
  startDate: string; // start Shamsi date
  interval: "monthly" | "weekly" | "yearly"; // default is monthly
  notes?: string;
  createdAt: string;
  installments: IndividualInstallment[];
}

export interface MonthlySummary {
  monthName: string;
  monthIndex: number; // 1 to 12
  year: number;
  totalDue: number;
  totalPaid: number;
  totalRemaining: number;
  count: number;
  paidCount: number;
  unpaidCount: number;
  overdueCount: number;
}
