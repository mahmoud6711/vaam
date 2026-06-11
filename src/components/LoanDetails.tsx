/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from "react";
import { LoanPlan, IndividualInstallment } from "../types";
import { 
  formatCurrency, 
  toPersianDigits, 
  formatJalaliReadable, 
  getTodayJalaliStr, 
  isDatePassed 
} from "../utils/jalali";
import { 
  CheckCircle, 
  X, 
  Clock, 
  Trash2, 
  XCircle, 
  CheckSquare, 
  Square, 
  Calendar, 
  Check, 
  AlertTriangle,
  FileText,
  DollarSign,
  ChevronDown,
  Coins
} from "lucide-react";

interface LoanDetailsProps {
  loan: LoanPlan;
  onClose: () => void;
  onDeleteLoan: (loanId: string) => void;
  onUpdateInstallment: (loanId: string, installmentId: string, updated: Partial<IndividualInstallment>) => void;
}

export default function LoanDetails({ 
  loan, 
  onClose, 
  onDeleteLoan, 
  onUpdateInstallment 
}: LoanDetailsProps) {
  
  // States for partial payment entry
  const [partialPayInstId, setPartialPayInstId] = useState<string | null>(null);
  const [partialAmountInput, setPartialAmountInput] = useState<string>("");

  // Calculate detailed progress stats for the selected loan
  const stats = useMemo(() => {
    let totalPaid = 0;
    let paidCount = 0;
    let overdueCount = 0;

    loan.installments.forEach(inst => {
      totalPaid += inst.paidAmount;
      if (inst.paidAmount >= inst.amount) {
        paidCount++;
      } else if (isDatePassed(inst.dueDate)) {
        overdueCount++;
      }
    });

    const totalRemaining = loan.totalAmount - totalPaid;
    const progressPercent = loan.totalAmount ? Math.round((totalPaid / loan.totalAmount) * 100) : 0;

    return {
      totalPaid,
      totalRemaining,
      paidCount,
      overdueCount,
      progressPercent,
      unpaidCount: loan.installmentsCount - paidCount
    };
  }, [loan]);

  // Handle Quick toggle pay (fully paid / fully unpaid)
  const handleToggleFullPay = (inst: IndividualInstallment) => {
    const isCurrentlyPaid = inst.paidAmount >= inst.amount;
    if (isCurrentlyPaid) {
      // Mark as unpaid (0 paid)
      onUpdateInstallment(loan.id, inst.id, {
        paidAmount: 0,
        paymentDate: undefined
      });
    } else {
      // Mark as fully paid
      onUpdateInstallment(loan.id, inst.id, {
        paidAmount: inst.amount,
        paymentDate: getTodayJalaliStr()
      });
    }
  };

  // Handle Submit partial payments
  const handlePartialPaymentSubmit = (inst: IndividualInstallment, e: React.FormEvent) => {
    e.preventDefault();
    const amountToApply = Number(partialAmountInput);
    if (isNaN(amountToApply) || amountToApply < 0) return;

    // Cap at total installment cost
    const newPaidAmount = Math.min(inst.amount, amountToApply);
    
    onUpdateInstallment(loan.id, inst.id, {
      paidAmount: newPaidAmount,
      paymentDate: newPaidAmount > 0 ? getTodayJalaliStr() : undefined
    });

    setPartialPayInstId(null);
    setPartialAmountInput("");
  };

  const handleOpenPartialPay = (inst: IndividualInstallment) => {
    setPartialPayInstId(inst.id);
    setPartialAmountInput(String(inst.paidAmount || ""));
  };

  const handleDelete = () => {
    if (window.confirm(`آیا از حذف اطلاعات بازپرداخت اقساط "${loan.title}" اطمینان دارید؟ این عمل غیرقابل بازگشت است.`)) {
      onDeleteLoan(loan.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[6px] flex items-center justify-center p-4 z-50 font-sans animate-fade-in" id="loan-details-modal">
      <div 
        className="glass-card border border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-right"
        id="loan-details-box"
      >
        
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 bg-white/5 flex justify-between items-center text-right">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-slate-105">{loan.title}</h3>
              <span className="text-[10px] text-slate-400 block mt-0.5 font-bold">دسته‌بندی: {loan.category}</span>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/5 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6" id="loan-details-body">
          
          {/* Progress Section */}
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 space-y-4 shadow-inner" id="progress-block">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-350">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>کل پرداخت شده: <strong className="font-bold text-slate-100">{toPersianDigits(formatCurrency(stats.totalPaid))}</strong> از {toPersianDigits(formatCurrency(loan.totalAmount))} تومان</span>
              </div>
              <span className="text-emerald-400 font-bold font-sans">{toPersianDigits(stats.progressPercent)}% پرداخت شده</span>
            </div>

            {/* Giant Progress Bar */}
            <div className="w-full bg-white/10 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${stats.progressPercent}%` }}
              />
            </div>

            {/* Microstats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs" id="microstats-grid">
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-right">
                <span className="text-[10px] text-slate-400 block font-bold">کل مانده بدهی</span>
                <span className="text-sm font-bold text-rose-400 block mt-0.5 font-sans">
                  {toPersianDigits(formatCurrency(stats.totalRemaining))} تومان
                </span>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-right">
                <span className="text-[10px] text-slate-400 block font-bold">اقساط تسویه شده</span>
                <span className="text-sm font-bold text-emerald-400 block mt-0.5 font-sans">
                  {toPersianDigits(stats.paidCount)} قسط
                </span>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-right">
                <span className="text-[10px] text-slate-400 block font-bold">اقساط جاری مانده</span>
                <span className="text-sm font-bold text-slate-205 block mt-0.5 font-sans">
                  {toPersianDigits(stats.unpaidCount)} قسط
                </span>
              </div>
              <div className="bg-white/5 p-2.5 rounded-xl border border-white/5 text-right">
                <span className="text-[10px] text-slate-400 block font-bold">اقساط معوقه گذشته</span>
                <span className={`text-sm font-bold block mt-0.5 font-sans ${stats.overdueCount > 0 ? "text-red-400 animate-pulse" : "text-slate-500"}`}>
                  {toPersianDigits(stats.overdueCount)} قسط
                </span>
              </div>
            </div>
          </div>

          {/* Description details */}
          {loan.notes && (
            <div className="bg-white/5 border border-white/5 rounded-xl p-4 text-xs text-slate-350 leading-relaxed font-bold" id="loan-meta-notes">
              <div className="font-bold text-slate-205 flex items-center gap-1.5 mb-1.5">
                <FileText className="h-4 w-4 text-emerald-400" />
                یادداشت مربوط به دوره
              </div>
              {loan.notes}
            </div>
          )}

          {/* Installments Schedule Grid Table */}
          <div className="space-y-3" id="payment-schedule-container">
            <h4 className="text-xs font-bold text-slate-205 block">برنامه زمانی و جدول تفکیکی اقساط ({toPersianDigits(loan.installmentsCount)} قسط)</h4>
            
            <div className="border border-white/5 rounded-2xl overflow-hidden bg-white/5/25" id="schedule-scrollable">
              <div className="divide-y divide-white/5 max-h-72 overflow-y-auto pr-1">
                {loan.installments.map((inst, index) => {
                  const isPaid = inst.paidAmount >= inst.amount;
                  const isPartiallyPaid = inst.paidAmount > 0 && inst.paidAmount < inst.amount;
                  const isOverdue = isDatePassed(inst.dueDate) && !isPaid;
                  
                  // Setup colors
                  let statusBg = "bg-white/5/20";
                  let statusTextAndIcon = (
                    <span className="text-[10px] text-slate-400 flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> پرداخت نشده
                    </span>
                  );

                  if (isPaid) {
                    statusBg = "bg-emerald-500/10";
                    statusTextAndIcon = (
                      <span className="text-[10px] text-emerald-450 font-bold flex items-center gap-1">
                        <CheckCircle className="h-3.5 w-3.5" /> تسویه کامل
                      </span>
                    );
                  } else if (isOverdue) {
                    statusBg = "bg-rose-500/10";
                    statusTextAndIcon = (
                      <span className="text-[10px] text-rose-450 font-bold flex items-center gap-1 animate-pulse">
                        <AlertTriangle className="h-3.5 w-3.5" /> قسط معوقه
                      </span>
                    );
                  } else if (isPartiallyPaid) {
                    statusBg = "bg-amber-500/10";
                    statusTextAndIcon = (
                      <span className="text-[10px] text-amber-450 font-bold flex items-center gap-1">
                        <Coins className="h-3.5 w-3.5 text-amber-500 animate-bounce" /> پرداخت جزئی
                      </span>
                    );
                  }

                  const isBeingPartiallyPaid = partialPayInstId === inst.id;

                  return (
                    <div 
                      key={inst.id}
                      className={`p-3.5 sm:p-5 flex flex-col gap-3 transition-colors duration-200 ${statusBg} hover:bg-white/10`}
                      id={`p-row-${inst.id}`}
                    >
                      {/* Row main description */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        
                        {/* Right details: Number and dates */}
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => handleToggleFullPay(inst)}
                            className="text-slate-500 hover:text-emerald-400 transition-colors p-0.5 cursor-pointer shrink-0"
                            title="تغییر وضعیت به تسویه"
                          >
                            {isPaid ? (
                              <CheckSquare className="h-5 w-5 text-emerald-500" />
                            ) : (
                              <Square className="h-5 w-5 text-slate-600" />
                            )}
                          </button>
                          
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-205">قسط شماره {toPersianDigits(inst.index)}</span>
                              <span className="text-[9px] text-slate-400 font-sans tracking-tight">({toPersianDigits(inst.dueDate)})</span>
                            </div>
                            
                            {/* Paid and Remaining text summaries */}
                            <div className="text-[10px] text-slate-400 mt-1 space-y-0.5 font-bold">
                              <div>مبلغ کل قسط: <span className="font-sans text-slate-105">{toPersianDigits(formatCurrency(inst.amount))} تومان</span></div>
                              {inst.paidAmount > 0 && (
                                <div>
                                  پرداخت شده: <span className="text-emerald-400 font-sans font-bold">{toPersianDigits(formatCurrency(inst.paidAmount))} ت</span>{" "}
                                  {inst.amount - inst.paidAmount > 0 && (
                                    <span>(مانده: <strong className="text-rose-450 font-sans font-bold">{toPersianDigits(formatCurrency(inst.amount - inst.paidAmount))} ت</strong>)</span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Status label and actions */}
                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          {statusTextAndIcon}
                          
                          {/* Payment date timestamp */}
                          {inst.paymentDate && (
                            <span className="text-[9px] text-slate-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5 font-sans font-bold">
                              پرداخت {toPersianDigits(inst.paymentDate)}
                            </span>
                          )}

                          <div className="flex items-center gap-1.5">
                            {/* Partial payment button */}
                            {!isPaid && (
                              <button
                                onClick={() => handleOpenPartialPay(inst)}
                                className="text-[10px] text-slate-300 hover:text-white border border-white/10 hover:bg-white/15 px-2.5 py-1 rounded transition-colors cursor-pointer font-bold"
                              >
                                ثبت مبلغ دلخواه
                              </button>
                            )}

                            {/* Full toggle button */}
                            <button
                              onClick={() => handleToggleFullPay(inst)}
                              className={`text-[10px] px-2.5 py-1 rounded font-bold transition-all cursor-pointer ${isPaid ? "bg-white/5 text-slate-350 hover:text-rose-400" : "bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 text-white"}`}
                            >
                              {isPaid ? "لغو تسویه" : "تسویه کامل"}
                            </button>
                          </div>
                        </div>

                      </div>

                      {/* Dropdown for partial payment inputs */}
                      {isBeingPartiallyPaid && (
                        <form 
                          onSubmit={(e) => handlePartialPaymentSubmit(inst, e)}
                          className="bg-white/5 border border-white/10 p-3 rounded-xl flex items-center justify-between gap-4 animate-fade-in"
                        >
                          <div className="flex-1 space-y-1">
                            <span className="text-[10px] text-slate-400 block font-bold">جمع کل پرداخت شده برای این قسط (تومان)</span>
                            <div className="relative">
                              <input
                                type="number"
                                required
                                max={inst.amount}
                                value={partialAmountInput}
                                onChange={(e) => setPartialAmountInput(e.target.value)}
                                className="w-full bg-slate-900 border border-white/10 text-xs text-slate-100 rounded-lg pr-3 pl-12 py-2 outline-none focus:border-emerald-500 font-sans font-bold"
                                placeholder="مثال: ۵۰۰۰۰۰"
                              />
                              <span className="absolute left-2.5 top-2 text-[10px] text-slate-400 font-bold">تومان</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 self-end">
                            <button
                              type="button"
                              onClick={() => {
                                setPartialPayInstId(null);
                                setPartialAmountInput("");
                              }}
                              className="bg-white/5 border border-white/5 text-slate-350 hover:text-white px-2.5 py-2 rounded-lg text-[10px] font-bold cursor-pointer"
                            >
                              لغو
                            </button>
                            <button
                              type="submit"
                              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 text-white font-bold px-3 py-2 rounded-lg text-[10px] cursor-pointer"
                            >
                              ذخیره مبلغ
                            </button>
                          </div>
                        </form>
                      )}

                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* Modal Footer Controls */}
        <div className="p-5 border-t border-white/10 flex justify-between items-center bg-white/5" id="loan-details-footer">
          <button
            onClick={handleDelete}
            className="flex items-center gap-1.5 text-xs text-rose-400 hover:text-rose-350 hover:bg-rose-500/25 px-4 py-2.5 rounded-xl transition-all cursor-pointer border border-rose-500/20 font-bold"
          >
            <Trash2 className="h-4 w-4" />
            حذف کل دوره اقساط
          </button>
          
          <button
            onClick={onClose}
            className="bg-white/10 hover:bg-white/20 text-slate-205 hover:text-white border border-white/5 font-bold px-5 py-2.5 rounded-xl text-xs transition-all cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>

      </div>
    </div>
  );
}
