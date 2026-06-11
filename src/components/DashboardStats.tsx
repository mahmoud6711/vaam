/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { LoanPlan, IndividualInstallment } from "../types";
import { 
  getTodayJalali, 
  isDatePassed, 
  formatCurrency, 
  toPersianDigits, 
  formatJalaliReadable, 
  addJalaliMonths,
  j2g
} from "../utils/jalali";
import { 
  DollarSign, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Bell, 
  FileText, 
  ChevronRight,
  TrendingDown,
  TrendingUp,
  CreditCard
} from "lucide-react";

interface DashboardStatsProps {
  loans: LoanPlan[];
  onSelectLoan: (loanId: string) => void;
  onPayInstallment: (loanId: string, installmentId: string, amount: number) => void;
  onOpenPaymentModal?: (loanId: string, installmentId: string) => void;
}

export default function DashboardStats({ 
  loans, 
  onSelectLoan, 
  onPayInstallment,
  onOpenPaymentModal
}: DashboardStatsProps) {
  const today = getTodayJalali();
  const todayStr = `${today.jy}/${String(today.jm).padStart(2, "0")}/${String(today.jd).padStart(2, "0")}`;

  // Analyze statistics
  let totalAllLoans = 0;
  let totalPaidOverall = 0;
  
  let totalCurrentMonthDue = 0;
  let totalCurrentMonthPaid = 0;
  
  let overdueInstallments: { loan: LoanPlan; inst: IndividualInstallment }[] = [];
  let upcomingInstallments: { loan: LoanPlan; inst: IndividualInstallment; daysLeft: number }[] = [];

  const currentYear = today.jy;
  const currentMonth = today.jm;

  loans.forEach(loan => {
    totalAllLoans += loan.totalAmount;
    
    loan.installments.forEach(inst => {
      totalPaidOverall += inst.paidAmount;
      
      const parts = inst.dueDate.split("/").map(Number);
      const isOverdue = isDatePassed(inst.dueDate) && inst.paidAmount < inst.amount;
      const isCurrentMonth = parts[0] === currentYear && parts[1] === currentMonth;

      if (isCurrentMonth) {
        totalCurrentMonthDue += inst.amount;
        totalCurrentMonthPaid += inst.paidAmount;
      }

      if (isOverdue) {
        overdueInstallments.push({ loan, inst });
      } else if (inst.paidAmount < inst.amount) {
        // Calculate exact days left by converting both dates to real Gregorian entities
        const targetG = j2g(parts[0], parts[1], parts[2]);
        const todayG = new Date();
        todayG.setHours(0, 0, 0, 0);
        targetG.setHours(0, 0, 0, 0);

        const diffTime = targetG.getTime() - todayG.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays >= 0 && diffDays <= 7) {
          upcomingInstallments.push({ loan, inst, daysLeft: diffDays });
        }
      }
    });
  });

  const totalRemainingOverall = totalAllLoans - totalPaidOverall;
  const totalCurrentMonthRemaining = totalCurrentMonthDue - totalCurrentMonthPaid;

  const handleQuickPay = (loanId: string, instId: string, fullAmount: number) => {
    if (onOpenPaymentModal) {
      onOpenPaymentModal(loanId, instId);
    } else {
      onPayInstallment(loanId, instId, fullAmount);
    }
  };

  return (
    <div className="w-full space-y-6" id="dashboard-statistics">
      
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4" id="stats-cards-grid">
        
        {/* Total Outstanding */}
        <div 
          className="glass-card rounded-2xl p-5 hover:border-white/20 transition-all duration-300 relative overflow-hidden"
          id="stat-total-debt"
        >
          <div className="absolute top-0 right-0 h-24 w-24 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-medium">کل مانده بدهی اقساط</p>
              <h3 className="text-xl md:text-2xl font-bold mt-2 text-rose-450 tracking-tight font-sans">
                {toPersianDigits(formatCurrency(totalRemainingOverall))}{" "}
                <span className="text-xs font-normal text-slate-400 font-sans">تومان</span>
              </h3>
            </div>
            <div className="p-2.5 bg-rose-500/15 rounded-xl text-rose-400 border border-rose-500/20">
              <TrendingDown className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>از مجموع کل {toPersianDigits(formatCurrency(totalAllLoans))} تومان</span>
            <span className="text-rose-455 font-bold font-sans">
              {toPersianDigits(
                Math.round(totalAllLoans ? (totalRemainingOverall / totalAllLoans) * 100 : 0)
              )}% مانده
            </span>
          </div>
        </div>

        {/* Current Month Commitment */}
        <div 
          className="glass-card rounded-2xl p-5 hover:border-white/20 transition-all duration-300 relative overflow-hidden"
          id="stat-current-month"
        >
          <div className="absolute top-0 right-0 h-24 w-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-medium">اقساط سررسید شده این ماه</p>
              <h3 className="text-xl md:text-2xl font-bold mt-2 text-amber-450 tracking-tight font-sans">
                {toPersianDigits(formatCurrency(totalCurrentMonthDue))}{" "}
                <span className="text-xs font-normal text-slate-400 font-sans">تومان</span>
              </h3>
            </div>
            <div className="p-2.5 bg-amber-500/15 rounded-xl text-amber-400 border border-amber-500/20">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <span>پرداخت‌شده: {toPersianDigits(formatCurrency(totalCurrentMonthPaid))} تومان</span>
            <span className="text-amber-455 font-bold font-sans">
              مانده: {toPersianDigits(formatCurrency(totalCurrentMonthRemaining))} ت
            </span>
          </div>
        </div>

        {/* Total Paid */}
        <div 
          className="glass-card rounded-2xl p-5 hover:border-white/20 transition-all duration-300 relative overflow-hidden"
          id="stat-total-paid"
        >
          <div className="absolute top-0 right-0 h-24 w-24 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-medium">مجموع مبالغ پرداخت شده</p>
              <h3 className="text-xl md:text-2xl font-bold mt-2 text-emerald-450 tracking-tight font-sans">
                {toPersianDigits(formatCurrency(totalPaidOverall))}{" "}
                <span className="text-xs font-normal text-slate-400 font-sans">تومان</span>
              </h3>
            </div>
            <div className="p-2.5 bg-emerald-500/15 rounded-xl text-emerald-400 border border-emerald-500/20">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/5">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${totalAllLoans ? (totalPaidOverall / totalAllLoans) * 100 : 0}%` }}
              />
            </div>
            <span className="mr-2 text-emerald-455 font-sans shrink-0 font-bold">
              {toPersianDigits(
                Math.round(totalAllLoans ? (totalPaidOverall / totalAllLoans) * 100 : 0)
              )}%
            </span>
          </div>
        </div>

        {/* Overdue Count */}
        <div 
          className="glass-card rounded-2xl p-5 hover:border-white/20 transition-all duration-300 relative overflow-hidden"
          id="stat-overdue-installments"
        >
          <div className="absolute top-0 right-0 h-24 w-24 bg-red-500/5 rounded-full blur-2xl pointer-events-none" />
          <div className="flex justify-between items-start">
            <div>
              <p className="text-slate-400 text-xs font-medium">تعداد اقساط معوقه (گذشته)</p>
              <h3 className={`text-xl md:text-2xl font-bold mt-2 tracking-tight font-sans ${overdueInstallments.length > 0 ? "text-rose-450" : "text-slate-300"}`}>
                {toPersianDigits(overdueInstallments.length)}{" "}
                <span className="text-xs font-normal text-slate-400">قسط</span>
              </h3>
            </div>
            <div className={`p-2.5 rounded-xl border ${overdueInstallments.length > 0 ? "bg-rose-500/15 text-rose-450 border-rose-500/25 animate-pulse" : "bg-white/5 text-slate-400 border-white/5"}`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 text-xs text-slate-400 flex justify-between">
            <span>تاریخ امروز: {toPersianDigits(todayStr)}</span>
          </div>
        </div>

      </div>

      {/* Reminders and Live Notifications Alert (سیستم اعلان هوشمند سررسیدها) */}
      {(overdueInstallments.length > 0 || upcomingInstallments.length > 0) && (
        <div className="glass-card rounded-2xl p-5 shadow-2xl space-y-4 border-white/10" id="notifications-reminders-panel">
          <div className="flex items-center gap-2 pb-2 border-b border-white/10">
            <div className="relative">
              <Bell className="h-5 w-5 text-amber-400 animate-bounce" />
              <span className="absolute -top-1.5 -right-1.5 bg-rose-550 text-[10px] text-white rounded-full h-4 w-4 flex items-center justify-center font-sans font-bold">
                {toPersianDigits(overdueInstallments.length + upcomingInstallments.length)}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-100">اعلان‌های سررسید و بدهی‌های جاری</h4>
              <p className="text-slate-400 text-[11px] mt-0.5">سیستم پایش زمان‌بندی بازپرداخت اقساط شما</p>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-3 pr-1" id="notifications-list">
            
            {/* Overdue (قفل‌شده و معوق) */}
            {overdueInstallments.map(({ loan, inst }) => (
              <div 
                key={inst.id}
                className="bg-rose-950/10 border border-rose-500/15 rounded-xl p-3.5 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors hover:bg-rose-950/20"
                id={`overdue-notif-${inst.id}`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-rose-500/15 text-rose-450 rounded-lg shrink-0 mt-0.5 border border-rose-500/20">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-rose-400 bg-rose-500/15 px-1.5 py-0.5 rounded border border-rose-500/25">معوقه</span>
                      <h5 className="text-sm font-bold text-slate-205">{loan.title}</h5>
                    </div>
                    <p className="text-slate-300 text-xs mt-1">
                      قسط شماره <strong className="font-sans text-rose-300">#{toPersianDigits(inst.index)}</strong> به مبلغ{" "}
                      <strong className="font-sans text-amber-250">{toPersianDigits(formatCurrency(inst.amount))} تومان</strong> قرار بود در تاریخ{" "}
                      <strong className="font-sans text-slate-300">{toPersianDigits(inst.dueDate)}</strong> پرداخت شود.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto self-end md:self-auto justify-end">
                  <button
                    onClick={() => onSelectLoan(loan.id)}
                    className="text-[11px] text-slate-350 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    جزئیات وام
                  </button>
                  <button
                    onClick={() => handleQuickPay(loan.id, inst.id, inst.amount)}
                    className="flex items-center gap-1 bg-gradient-to-r from-rose-550 to-orange-500 hover:opacity-90 active:scale-95 text-white text-[11px] font-extrabold px-3 py-1.5 rounded-lg shadow-md transition-all cursor-pointer"
                  >
                    <CreditCard className="h-3 w-3" />
                    تسویه فوری
                  </button>
                </div>
              </div>
            ))}

            {/* Upcoming (سررسید نزدیک) */}
            {upcomingInstallments.map(({ loan, inst, daysLeft }) => (
              <div 
                key={inst.id}
                className="bg-amber-950/10 border border-amber-500/15 rounded-xl p-3.5 flex flex-col md:flex-row justify-between items-start md:items-center gap-3 transition-colors hover:bg-amber-950/15"
                id={`upcoming-notif-${inst.id}`}
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-500/15 text-amber-450 rounded-lg shrink-0 mt-0.5 border border-amber-500/25">
                    <Clock className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-450 bg-amber-500/15 px-1.5 py-0.5 rounded border border-amber-500/25">
                        {daysLeft === 0 ? "امروز سررسید" : `سررسید ${toPersianDigits(daysLeft)} روز دیگر`}
                      </span>
                      <h5 className="text-sm font-bold text-slate-205">{loan.title}</h5>
                    </div>
                    <p className="text-slate-300 text-xs mt-1">
                      قسط شماره <strong className="font-sans text-slate-300">#{toPersianDigits(inst.index)}</strong> به مبلغ{" "}
                      <strong className="font-sans text-amber-250">{toPersianDigits(formatCurrency(inst.amount))} تومان</strong> در تاریخ{" "}
                      <strong className="font-sans text-slate-300">{toPersianDigits(inst.dueDate)}</strong> سررسید می‌شود.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto self-end md:self-auto justify-end">
                  <button
                    onClick={() => onSelectLoan(loan.id)}
                    className="text-[11px] text-slate-350 hover:text-white px-2.5 py-1.5 rounded-lg border border-white/10 hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    جزئیات وام
                  </button>
                  <button
                    onClick={() => handleQuickPay(loan.id, inst.id, inst.amount)}
                    className="flex items-center gap-1 bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 text-[11px] font-extrabold px-3 py-1.5 rounded-lg shadow-md transition-all cursor-pointer active:scale-95"
                  >
                    <CreditCard className="h-3 w-3" />
                    پرداخت قسط
                  </button>
                </div>
              </div>
            ))}

          </div>
        </div>
      )}
    </div>
  );
}
