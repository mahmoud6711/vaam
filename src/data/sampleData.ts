/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LoanPlan } from "../types";
import { getTodayJalali, addJalaliMonths } from "../utils/jalali";

export function generateSampleData(): LoanPlan[] {
  const today = getTodayJalali();
  const currentYear = today.jy;
  const currentMonthNum = today.jm;

  // Plan 1: Bank Loan (وام مسکن مهر)
  // Started 3 months ago, 12 installments, some paid
  const loan1Id = "loan-bank-1";
  const startMonth1 = Math.max(1, currentMonthNum - 3);
  const startDate1 = `${currentYear}/${String(startMonth1).padStart(2, "0")}/10`;
  const installmentAmount1 = 1200000;
  const count1 = 12;
  const insts1 = [];
  
  for (let i = 0; i < count1; i++) {
    const dueDate = addJalaliMonths(startDate1, i);
    const dueDateParts = dueDate.split("/").map(Number);
    
    // Determine payment status based on whether the date has passed relative to today's date
    const dG = dueDateParts[0] * 10000 + dueDateParts[1] * 100 + dueDateParts[2];
    const tG = today.jy * 10000 + today.jm * 100 + today.jd;
    
    let paidAmount = 0;
    let paymentDate: string | undefined = undefined;
    
    if (dG < tG) {
      // Past installments - marked as Paid
      paidAmount = installmentAmount1;
      paymentDate = dueDate; // paid on due date
    } else if (dG === tG || (dueDateParts[0] === today.jy && dueDateParts[1] === today.jm)) {
      // Due this month - keep unpaid or partially paid for demonstration
      paidAmount = 0;
    }
    
    insts1.push({
      id: `${loan1Id}-inst-${i + 1}`,
      loanId: loan1Id,
      index: i + 1,
      dueDate,
      amount: installmentAmount1,
      paidAmount,
      paymentDate,
      notes: i < 3 ? "تسویه از طریق کسر اقساط کارت بانک ملی" : undefined
    });
  }

  const plan1: LoanPlan = {
    id: loan1Id,
    title: "وام بانک مسکن",
    category: "وام بانکی",
    totalAmount: installmentAmount1 * count1,
    installmentsCount: count1,
    startDate: startDate1,
    interval: "monthly",
    notes: "وام خرید مسکن - بازپرداخت ماهانه از کارت شتابی بانک مسکن",
    createdAt: new Date().toISOString(),
    installments: insts1
  };

  // Plan 2: Laptop purchase (خرید لپ‌تاپ اقساطی)
  // Started 2 months ago, 6 installments
  const loan2Id = "loan-purchase-2";
  const startMonth2 = Math.max(1, currentMonthNum - 1);
  const startDate2 = `${currentYear}/${String(startMonth2).padStart(2, "0")}/25`;
  const installmentAmount2 = 3500000;
  const count2 = 6;
  const insts2 = [];
  
  for (let i = 0; i < count2; i++) {
    const dueDate = addJalaliMonths(startDate2, i);
    const dueDateParts = dueDate.split("/").map(Number);
    const dG = dueDateParts[0] * 10000 + dueDateParts[1] * 100 + dueDateParts[2];
    const tG = today.jy * 10000 + today.jm * 100 + today.jd;
    
    let paidAmount = 0;
    let paymentDate: string | undefined = undefined;
    
    if (dG < tG) {
      // Past installments
      paidAmount = installmentAmount2;
      paymentDate = dueDate;
    }
    
    insts2.push({
      id: `${loan2Id}-inst-${i + 1}`,
      loanId: loan2Id,
      index: i + 1,
      dueDate,
      amount: installmentAmount2,
      paidAmount,
      paymentDate,
      notes: undefined
    });
  }

  const plan2: LoanPlan = {
    id: loan2Id,
    title: "خرید اقساطی لپ‌تاپ",
    category: "خرید اقساطی",
    totalAmount: installmentAmount2 * count2,
    installmentsCount: count2,
    startDate: startDate2,
    interval: "monthly",
    notes: "لپ‌تاپ گیمینگ ایسوس به صورت اقساط ۶ ماهه از فروشگاه دیجی‌کالا",
    createdAt: new Date().toISOString(),
    installments: insts2
  };

  // Plan 3: Car registration (خرید اقساطی خودرو)
  // Started this month, 24 installments - All unpaid so far
  const loan3Id = "loan-car-3";
  const startDate3 = `${currentYear}/${String(currentMonthNum).padStart(2, "0")}/05`;
  const installmentAmount3 = 15000000;
  const count3 = 12; // keep it shorter for faster render/clean display
  const insts3 = [];
  
  for (let i = 0; i < count3; i++) {
    const dueDate = addJalaliMonths(startDate3, i);
    const dueDateParts = dueDate.split("/").map(Number);
    const dG = dueDateParts[0] * 10000 + dueDateParts[1] * 100 + dueDateParts[2];
    const tG = today.jy * 10000 + today.jm * 100 + today.jd;
    
    let paidAmount = 0;
    // Let's mark index 1 as overdue if it passed
    if (i === 0 && dG < tG) {
      // Overdue for demo!
      paidAmount = 0;
    }

    insts3.push({
      id: `${loan3Id}-inst-${i + 1}`,
      loanId: loan3Id,
      index: i + 1,
      dueDate,
      amount: installmentAmount3,
      paidAmount,
      paymentDate: undefined,
      notes: undefined
    });
  }

  const plan3: LoanPlan = {
    id: loan3Id,
    title: "لیزینگ خودرو تارا",
    category: "خرید خودرو",
    totalAmount: installmentAmount3 * count3,
    installmentsCount: count3,
    startDate: startDate3,
    interval: "monthly",
    notes: "قسط لیزینگ ایران خودرو طرح اقساطی ۱۲ ماهه",
    createdAt: new Date().toISOString(),
    installments: insts3
  };

  return [plan1, plan2, plan3];
}
