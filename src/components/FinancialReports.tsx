/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { LoanPlan, IndividualInstallment } from "../types";
import { 
  getTodayJalali, 
  getMonthName, 
  formatCurrency, 
  toPersianDigits, 
  isDatePassed 
} from "../utils/jalali";
import { 
  FileSpreadsheet, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  ChevronDown, 
  ChevronUp, 
  Search, 
  Filter, 
  TrendingDown, 
  CreditCard 
} from "lucide-react";

interface FinancialReportsProps {
  loans: LoanPlan[];
  onOpenLoanDetails: (loanId: string) => void;
  onPayInstallment: (loanId: string, installmentId: string, amount: number) => void;
}

interface MonthlyGroup {
  key: string; // YYYY/MM
  year: number;
  month: number;
  monthName: string;
  installments: {
    loan: LoanPlan;
    inst: IndividualInstallment;
  }[];
  totalDue: number;
  totalPaid: number;
  totalRemaining: number;
  status: "cleared" | "pending" | "has_overdue";
}

export default function FinancialReports({ 
  loans, 
  onOpenLoanDetails, 
  onPayInstallment 
}: FinancialReportsProps) {
  const today = getTodayJalali();
  const currentYear = today.jy;

  // Selected filters
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [expandedMonths, setExpandedMonths] = useState<{ [key: string]: boolean }>({});

  // Compile monthly groups
  const monthlyGroups = useMemo(() => {
    const groups: { [key: string]: MonthlyGroup } = {};

    loans.forEach(loan => {
      loan.installments.forEach(inst => {
        const parts = inst.dueDate.split("/").map(Number);
        if (parts.length === 3) {
          const year = parts[0];
          const month = parts[1];
          const key = `${year}/${String(month).padStart(2, "0")}`;

          if (!groups[key]) {
            groups[key] = {
              key,
              year,
              month,
              monthName: getMonthName(month),
              installments: [],
              totalDue: 0,
              totalPaid: 0,
              totalRemaining: 0,
              status: "cleared"
            };
          }

          groups[key].installments.push({ loan, inst });
          groups[key].totalDue += inst.amount;
          groups[key].totalPaid += inst.paidAmount;
          groups[key].totalRemaining += (inst.amount - inst.paidAmount);
        }
      });
    });

    // Compute aggregate status for each month group and sort installments by due date
    Object.values(groups).forEach(g => {
      // Sort installments inside month by day
      g.installments.sort((a, b) => a.inst.dueDate.localeCompare(b.inst.dueDate));

      let hasOverdue = false;
      let hasUnpaid = false;

      g.installments.forEach(({ inst }) => {
        const isOverdue = isDatePassed(inst.dueDate) && inst.paidAmount < inst.amount;
        if (isOverdue) {
          hasOverdue = true;
        } else if (inst.paidAmount < inst.amount) {
          hasUnpaid = true;
        }
      });

      if (hasOverdue) {
        g.status = "has_overdue";
      } else if (hasUnpaid) {
        g.status = "pending";
      } else {
        g.status = "cleared";
      }
    });

    return Object.values(groups).sort((a, b) => b.key.localeCompare(a.key)); // Newest first
  }, [loans]);

  // Available years list
  const availableYears = useMemo(() => {
    const years = new Set<number>([currentYear]);
    loans.forEach(loan => {
      loan.installments.forEach(inst => {
        const y = Number(inst.dueDate.split("/")[0]);
        if (!isNaN(y)) {
          years.add(y);
        }
      });
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [loans, currentYear]);

  // Filter groups
  const filteredGroups = useMemo(() => {
    return monthlyGroups.filter(g => {
      const matchYear = g.year === selectedYear;
      const matchStatus = 
        statusFilter === "all" || 
        (statusFilter === "cleared" && g.status === "cleared") ||
        (statusFilter === "pending" && g.status === "pending") ||
        (statusFilter === "has_overdue" && g.status === "has_overdue");
      return matchYear && matchStatus;
    });
  }, [monthlyGroups, selectedYear, statusFilter]);

  const toggleMonthExpand = (key: string) => {
    setExpandedMonths(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handlePayInstallment = (loanId: string, instId: string, amount: number, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid expanding the accordion row
    onPayInstallment(loanId, instId, amount);
  };

  return (
    <div className="glass-card rounded-2xl p-6 space-y-6" id="financial-reports-panel">
      
      {/* Report Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-5" id="report-title-filters">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-500/15 text-emerald-400 rounded-xl border border-emerald-500/20">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-100">گزارش‌های مالی ماهانه</h3>
            <p className="text-slate-400 text-xs mt-0.5">بررسی وضعیت ماه به ماه بازپرداخت اقساط شما در سال انتخابی</p>
          </div>
        </div>

        {/* Toolbar selectors */}
        <div className="flex flex-wrap items-center gap-3 text-xs" id="reports-toolbar">
          
          {/* Year selector */}
          <div className="flex items-center gap-1 bg-white/5 px-3 py-2 rounded-xl border border-white/10 text-slate-205">
            <span className="text-slate-400">سال:</span>
            <select 
              value={selectedYear} 
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="bg-transparent border-none text-slate-100 font-sans outline-none cursor-pointer font-bold"
            >
              {availableYears.map(y => (
                <option key={y} value={y} className="bg-slate-900 text-slate-200">{toPersianDigits(y)}</option>
              ))}
            </select>
          </div>

          {/* Status filter buttons */}
          <div className="flex bg-white/5 rounded-xl p-1 border border-white/10" id="status-tabs">
            <button
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${statusFilter === "all" ? "bg-white/10 text-white font-bold" : "text-slate-400 hover:text-slate-205"}`}
            >
              همه ماه‌ها
            </button>
            <button
              onClick={() => setStatusFilter("has_overdue")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${statusFilter === "has_overdue" ? "bg-rose-500/20 border border-rose-500/25 text-rose-300 font-bold" : "text-slate-400 hover:text-rose-400"}`}
            >
              <AlertCircle className="h-3 w-3" />
              دارای معوقه
            </button>
            <button
              onClick={() => setStatusFilter("pending")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${statusFilter === "pending" ? "bg-amber-500/20 border border-amber-500/25 text-amber-400 font-bold" : "text-slate-400 hover:text-amber-400"}`}
            >
              <TrendingDown className="h-3 w-3" />
              جاری
            </button>
            <button
              onClick={() => setStatusFilter("cleared")}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1 cursor-pointer ${statusFilter === "cleared" ? "bg-emerald-500/20 border border-emerald-500/25 text-emerald-400 font-bold" : "text-slate-400 hover:text-emerald-400"}`}
            >
              <CheckCircle className="h-3 w-3" />
              تسویه‌شده‌
            </button>
          </div>

        </div>
      </div>

      {/* Reports List */}
      <div className="space-y-4 font-sans" id="reports-accordions-group">
        {filteredGroups.length > 0 ? (
          filteredGroups.map(group => {
            const isExpanded = !!expandedMonths[group.key];
            
            // Define month card indicator styles based on status
            let borderStyle = "border-white/10 hover:border-white/20";
            let statusBadge = (
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                <CheckCircle className="h-3 w-3" /> تسویه شده
              </span>
            );

            if (group.status === "has_overdue") {
              borderStyle = "border-rose-500/15 hover:border-rose-500/25 bg-rose-950/5";
              statusBadge = (
                <span className="flex items-center gap-1 text-[11px] font-bold text-rose-400 bg-rose-500/15 border border-rose-500/25 px-2 py-0.5 rounded-full animate-pulse">
                  <AlertCircle className="h-3 w-3" /> دارای اقساط معوقه
                </span>
              );
            } else if (group.status === "pending") {
              borderStyle = "border-amber-500/15 hover:border-amber-500/25";
              statusBadge = (
                <span className="flex items-center gap-1 text-[11px] font-bold text-amber-450 bg-amber-500/15 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  <TrendingDown className="h-3 w-3" /> اقساط پرداخت نشده
                </span>
              );
            }

            return (
              <div 
                key={group.key} 
                className={`glass-card border rounded-2xl transition-all duration-300 overflow-hidden ${borderStyle}`}
                id={`report-month-${group.key}`}
              >
                {/* Month Summary Bar */}
                <div 
                  onClick={() => toggleMonthExpand(group.key)}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-white/5 h-11 w-11 rounded-xl flex flex-col justify-center items-center text-slate-205 font-bold border border-white/10 shadow-sm">
                      <span className="text-[10px] text-slate-400">ماه</span>
                      <span className="text-sm mt-[-2px]">{toPersianDigits(group.month)}</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-100">
                        {group.monthName} {toPersianDigits(group.year)}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        شامل {toPersianDigits(group.installments.length)} قسط به ارزش کل{" "}
                        <strong className="font-bold text-slate-205">{toPersianDigits(formatCurrency(group.totalDue))}</strong> تومان
                      </p>
                    </div>
                  </div>

                  {/* Financial Stats Grid inside month bar */}
                  <div className="grid grid-cols-3 gap-3 md:gap-6 bg-white/5 p-2.5 rounded-xl border border-white/5 text-right md:-mr-4 md:-my-2">
                    <div>
                      <span className="block text-[9px] text-slate-400">کل سررسید</span>
                      <span className="text-xs font-bold text-slate-205 mt-0.5 inline-block font-sans">
                        {toPersianDigits(formatCurrency(group.totalDue))} ت
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-emerald-400 font-bold">پرداخت شده</span>
                      <span className="text-xs font-bold text-emerald-450 mt-0.5 inline-block font-sans">
                        {toPersianDigits(formatCurrency(group.totalPaid))} ت
                      </span>
                    </div>
                    <div>
                      <span className="block text-[9px] text-rose-455 font-bold">مانده بدهی</span>
                      <span className={`text-xs font-bold mt-0.5 inline-block font-sans ${group.totalRemaining > 0 ? "text-rose-450" : "text-slate-400"}`}>
                        {toPersianDigits(formatCurrency(group.totalRemaining))} ت
                      </span>
                    </div>
                  </div>

                  {/* Expansion controls */}
                  <div className="flex items-center gap-3 justify-between md:justify-end">
                    {statusBadge}
                    <div className="text-slate-400 p-1 hover:text-slate-200 hover:bg-white/5 rounded-lg transition-colors">
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </div>
                </div>

                {/* Extended Details Dropdown (جدول اقساط این ماه) */}
                {isExpanded && (
                  <div className="border-t border-white/10 bg-white/5/10 p-4 transition-all" id={`month-drawer-${group.key}`}>
                    <h5 className="text-xs font-bold text-slate-350 mb-3 block">شرح اقساط سررسید شده در {group.monthName}:</h5>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-white/5 text-slate-400 text-[11px]">
                            <th className="py-2.5 px-3">شماره / عنوان وام</th>
                            <th className="py-2.5 px-3">تاریخ سررسید</th>
                            <th className="py-2.5 px-3">مبلغ قسط</th>
                            <th className="py-2.5 px-3">مبلغ پرداخت شده</th>
                            <th className="py-2.5 px-3">وضعیت سررسید</th>
                            <th className="py-2.5 px-3 text-left">عملیات</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {group.installments.map(({ loan, inst }) => {
                            const isOverdue = isDatePassed(inst.dueDate) && inst.paidAmount < inst.amount;
                            const isPaid = inst.paidAmount >= inst.amount;
                            
                            let rowBg = "hover:bg-white/5/20";
                            let statusLabel = (
                              <span className="text-[10px] text-emerald-400 bg-emerald-500/15 border border-emerald-500/20 px-2 py-0.5 rounded font-bold">پرداخت شده</span>
                            );

                            if (isOverdue) {
                              rowBg = "bg-rose-500/5 hover:bg-rose-500/10";
                              statusLabel = (
                                <span className="text-[10px] text-rose-450 bg-rose-500/15 border border-rose-500/25 px-2 py-0.5 rounded font-bold animate-pulse">معوقه گذشته</span>
                              );
                            } else if (!isPaid) {
                              statusLabel = (
                                <span className="text-[10px] text-amber-450 bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 rounded font-bold">منتظر پرداخت</span>
                              );
                            }

                            return (
                              <tr key={inst.id} className={`transition-colors duration-200 ${rowBg}`}>
                                <td className="py-3 px-3">
                                  <div className="flex flex-col">
                                    <span className="font-bold text-slate-205">{loan.title}</span>
                                    <span className="text-[10px] text-slate-400 mt-0.5 font-sans">
                                      قسط {toPersianDigits(inst.index)} از {toPersianDigits(loan.installmentsCount)}
                                    </span>
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-bold text-slate-300 tracking-tight font-sans">
                                  {toPersianDigits(inst.dueDate)}
                                </td>
                                <td className="py-3 px-3 font-bold text-slate-205 font-sans">
                                  {toPersianDigits(formatCurrency(inst.amount))} تومان
                                </td>
                                <td className="py-3 px-3 text-slate-400 font-sans">
                                  {inst.paidAmount > 0 ? (
                                    <span className="text-emerald-450 font-bold">
                                      {toPersianDigits(formatCurrency(inst.paidAmount))} ت
                                    </span>
                                  ) : (
                                    <span className="text-slate-500 font-bold">۰</span>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  {statusLabel}
                                </td>
                                <td className="py-3 px-3 text-left">
                                  <div className="flex items-center gap-1.5 justify-end">
                                    <button
                                      onClick={() => onOpenLoanDetails(loan.id)}
                                      className="text-[10px] bg-white/5 border border-white/10 hover:bg-white/10 text-slate-350 hover:text-white px-2.5 py-1 rounded transition-colors cursor-pointer"
                                    >
                                      مدیریت وام
                                    </button>
                                    {!isPaid && (
                                      <button
                                        onClick={(e) => handlePayInstallment(loan.id, inst.id, inst.amount, e)}
                                        className="flex items-center gap-1 text-[10px] bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 active:scale-95 text-white font-bold px-2.5 py-1 rounded shadow-md transition-all cursor-pointer"
                                      >
                                        <CreditCard className="h-3 w-3" />
                                        تسویه
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        ) : (
          <div className="text-center py-12 glass-card rounded-2xl text-slate-400 text-xs border border-white/5">
            هیچ گزارشی برای فیلترهای کنونی در سال {toPersianDigits(selectedYear)} پیدا نشد.
          </div>
        )}
      </div>

    </div>
  );
}
