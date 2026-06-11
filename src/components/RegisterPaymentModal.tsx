/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { LoanPlan, IndividualInstallment } from "../types";
import { 
  getTodayJalali, 
  toPersianDigits, 
  formatCurrency, 
  getTodayJalaliStr,
  getMonthName
} from "../utils/jalali";
import { 
  X, 
  Coins, 
  Calendar, 
  Info, 
  CreditCard, 
  Plus, 
  FileText, 
  CheckCircle,
  Hash
} from "lucide-react";

interface RegisterPaymentModalProps {
  loans: LoanPlan[];
  onClose: () => void;
  onSavePayment: (
    loanId: string,
    installmentId: string,
    paidAmount: number,
    paymentDate: string,
    notes?: string
  ) => void;
  initialLoanId?: string | null;
  initialInstallmentId?: string | null;
}

export default function RegisterPaymentModal({
  loans,
  onClose,
  onSavePayment,
  initialLoanId = null,
  initialInstallmentId = null
}: RegisterPaymentModalProps) {
  // 1. Loan Selection
  const [selectedLoanId, setSelectedLoanId] = useState<string>("");
  
  // Initialize with initialLoanId if passed, or default to first loan that has unpaid installments
  useEffect(() => {
    if (initialLoanId) {
      setSelectedLoanId(initialLoanId);
    } else if (loans.length > 0) {
      // Find first loan with unpaid installments
      const firstUnpaidLoan = loans.find(l => 
        l.installments.some(inst => inst.paidAmount < inst.amount)
      );
      if (firstUnpaidLoan) {
        setSelectedLoanId(firstUnpaidLoan.id);
      } else {
        setSelectedLoanId(loans[0].id);
      }
    }
  }, [initialLoanId, loans]);

  // Current selected loan object
  const selectedLoan = useMemo(() => {
    return loans.find(l => l.id === selectedLoanId) || null;
  }, [loans, selectedLoanId]);

  // Unpaid/Partially paid installments of selected loan
  const eligibleInstallments = useMemo(() => {
    if (!selectedLoan) return [];
    // Sort installments by index so user sees them in order
    return [...selectedLoan.installments].sort((a, b) => a.index - b.index);
  }, [selectedLoan]);

  // 2. Installment Selection
  const [selectedInstId, setSelectedInstId] = useState<string>("");

  // Determine standard recommended installment (first unpaid)
  const recommendedInst = useMemo(() => {
    if (!eligibleInstallments.length) return null;
    return eligibleInstallments.find(inst => inst.paidAmount < inst.amount) || null;
  }, [eligibleInstallments]);

  // Handle selected installment change or auto-selection
  useEffect(() => {
    if (initialInstallmentId) {
      setSelectedInstId(initialInstallmentId);
    } else if (recommendedInst) {
      setSelectedInstId(recommendedInst.id);
    } else if (eligibleInstallments.length > 0) {
      setSelectedInstId(eligibleInstallments[0].id);
    } else {
      setSelectedInstId("");
    }
  }, [initialInstallmentId, recommendedInst, eligibleInstallments]);

  // Current selected installment object
  const selectedInst = useMemo(() => {
    return eligibleInstallments.find(i => i.id === selectedInstId) || null;
  }, [eligibleInstallments, selectedInstId]);

  // 3. Amount state & details
  const [amountInput, setAmountInput] = useState<string>("");
  
  // Track custom payment option vs full pay
  const [payType, setPayType] = useState<"full" | "custom">("full");

  // Sync amount with installment selection
  useEffect(() => {
    if (selectedInst) {
      const remaining = selectedInst.amount - selectedInst.paidAmount;
      if (payType === "full") {
        setAmountInput(String(remaining));
      }
    } else {
      setAmountInput("");
    }
  }, [selectedInst, payType]);

  // 4. Date Picker states
  const today = useMemo(() => getTodayJalali(), []);
  const [payYear, setPayYear] = useState<number>(today.jy);
  const [payMonth, setPayMonth] = useState<number>(today.jm);
  const [payDay, setPayDay] = useState<number>(today.jd);

  // Years option
  const yearChoices = useMemo(() => {
    const currentYear = today.jy;
    return Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);
  }, [today.jy]);

  // Validate days in selected shamsi month
  const maxDaysForSelectedMonth = useMemo(() => {
    if (payMonth <= 6) return 31;
    if (payMonth === 12) return 29; // approximate shamsi leap
    return 30;
  }, [payMonth]);

  useEffect(() => {
    if (payDay > maxDaysForSelectedMonth) {
      setPayDay(maxDaysForSelectedMonth);
    }
  }, [payMonth, payDay, maxDaysForSelectedMonth]);

  const paymentDateString = useMemo(() => {
    return `${payYear}/${String(payMonth).padStart(2, "0")}/${String(payDay).padStart(2, "0")}`;
  }, [payYear, payMonth, payDay]);

  // 5. Notes / Tracking Code
  const [receiptNumber, setReceiptNumber] = useState<string>("");
  const [notes, setNotes] = useState<string>("");

  // Error validations
  const [errors, setErrors] = useState<{ loan?: string; inst?: string; amount?: string }>({});

  const handlePaySelectionChange = (type: "full" | "custom") => {
    setPayType(type);
    if (type === "full" && selectedInst) {
      setAmountInput(String(selectedInst.amount - selectedInst.paidAmount));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof errors = {};

    if (!selectedLoanId) {
      newErrors.loan = "لطفاً ابتدا یک وام انتخاب کنید.";
    }
    if (!selectedInstId) {
      newErrors.inst = "لطفاً یک تاریخ قسط معتبر انتخاب فرمایید.";
    }

    const numericAmount = Number(amountInput);
    if (!amountInput || isNaN(numericAmount) || numericAmount <= 0) {
      newErrors.amount = "مبلغ پرداختی معتبری را وارد کنید.";
    } else if (selectedInst && numericAmount > (selectedInst.amount - selectedInst.paidAmount)) {
      newErrors.amount = "مبلغ وارد شده نباید بیشتر از مانده قسط باشد.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Prepare note tracking
    let finalNotes = notes.trim();
    if (receiptNumber.trim()) {
      const trackingPrefix = `کد پیگیری بانکی: ${receiptNumber.trim()}`;
      finalNotes = finalNotes ? `${trackingPrefix} | ${finalNotes}` : trackingPrefix;
    }

    onSavePayment(
      selectedLoanId,
      selectedInstId,
      numericAmount + (selectedInst?.paidAmount || 0),
      paymentDateString,
      finalNotes || undefined
    );
  };

  const getStatusLabelText = (inst: IndividualInstallment) => {
    const isPaid = inst.paidAmount >= inst.amount;
    const isPartial = inst.paidAmount > 0 && inst.paidAmount < inst.amount;
    if (isPaid) return "تسویه کامل";
    if (isPartial) return `پرداخت‌شده: ${toPersianDigits(formatCurrency(inst.paidAmount))} ت (مانده: ${toPersianDigits(formatCurrency(inst.amount - inst.paidAmount))} ت)`;
    return `مبلغ قسط: ${toPersianDigits(formatCurrency(inst.amount))} ت`;
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[6px] flex items-center justify-center p-4 z-50 font-sans" id="register-payment-modal">
      <div 
        className="glass-card border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-right animate-fade-in"
        id="register-payment-form-box"
      >
        
        {/* Modal Header */}
        <div className="p-5 border-b border-white/10 bg-white/5 flex justify-between items-center text-right">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-bold text-slate-100">ثبت رسمی پرداخت قسط</h3>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/5 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="flex-1 overflow-y-auto p-6" id="register-payment-content">
          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Info Helper Banner */}
            <div className="bg-emerald-500/10 border border-emerald-500/20 p-3.5 rounded-xl text-xs text-slate-300 leading-relaxed flex items-start gap-2.5">
              <Info className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                شما می‌توانید از این قسمت رسیدهای پرداختی خود را ثبت کنید. پرداخت ثبت شده به عنوان وضعیت تسویه روی وام مربوطه ثبت خواهد شد و نمودارهای آماری داشبورد را به‌روزرسانی می‌کند.
              </div>
            </div>

            {/* Dropdown 1: Select Loan */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-350 block">انتخاب وام یا خرید اقساطی <span className="text-rose-500">*</span></label>
              <select
                value={selectedLoanId}
                onChange={(e) => {
                  setSelectedLoanId(e.target.value);
                  setErrors(prev => ({ ...prev, loan: "" }));
                  setPayType("full");
                }}
                className="w-full bg-slate-900 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-3 py-3 text-sm text-slate-100 outline-none transition-all font-bold"
              >
                <option value="" disabled className="text-slate-500">انتخاب کنید...</option>
                {loans.map(loan => {
                  const unpaidCount = loan.installments.filter(i => i.paidAmount < i.amount).length;
                  return (
                    <option key={loan.id} value={loan.id} className="bg-slate-950 text-slate-200">
                      {loan.title} ({loan.category}) — {toPersianDigits(unpaidCount)} قسط تسویه نشده
                    </option>
                  );
                })}
              </select>
              {errors.loan && <span className="text-[10px] text-rose-400 font-bold block">{errors.loan}</span>}
            </div>

            {/* Dropdown 2: Select Installment number/due date */}
            {selectedLoan && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-350 block">انتخاب قسط بازپرداختی <span className="text-rose-500">*</span></label>
                  <select
                    value={selectedInstId}
                    onChange={(e) => {
                      setSelectedInstId(e.target.value);
                      setErrors(prev => ({ ...prev, inst: "" }));
                      setPayType("full");
                    }}
                    className="w-full bg-slate-900 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-3 py-3 text-sm text-slate-100 outline-none transition-all font-bold"
                  >
                    <option value="" disabled className="text-slate-500">انتخاب قسط...</option>
                    {eligibleInstallments.map(inst => {
                      const isRecommended = recommendedInst && recommendedInst.id === inst.id;
                      const isPaid = inst.paidAmount >= inst.amount;
                      return (
                        <option 
                          key={inst.id} 
                          value={inst.id} 
                          className={`bg-slate-950 ${isPaid ? "text-slate-500" : isRecommended ? "text-emerald-400 font-bold" : "text-slate-200"}`}
                        >
                          قسط {toPersianDigits(inst.index)} (سررسید {toPersianDigits(inst.dueDate)}) {isRecommended ? "⭐ (سررسید پیشنهادی بعدی)" : ""} {isPaid ? "— (تسویه شده)" : ""}
                        </option>
                      );
                    })}
                  </select>
                  {errors.inst && <span className="text-[10px] text-rose-400 font-bold block">{errors.inst}</span>}
                </div>

                {/* Microstatus of selected installment */}
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-350 block">وضعیت فعلی قسط انتخاب شده</span>
                  <div className="bg-white/5 border border-white/8 rounded-xl p-3 text-xs flex items-center h-11.5 text-slate-200 font-medium">
                    {selectedInst ? (
                      <span className="flex items-center gap-1.5 font-bold">
                        <CheckCircle className={`h-4 w-4 shrink-0 ${selectedInst.paidAmount >= selectedInst.amount ? "text-emerald-400" : "text-slate-500"}`} />
                        {getStatusLabelText(selectedInst)}
                      </span>
                    ) : (
                      <span className="text-slate-400">ابتدا قسط را انتخاب کنید.</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Input 3: Amount to pay & Quick Select tabs */}
            {selectedInst && (
              <div className="p-4 bg-white/5 border border-white/10 rounded-xl space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-350">نحوه پرداخت مبلغ قسط</span>
                  <div className="flex bg-slate-900/60 rounded-lg p-0.5 border border-white/5" id="pay-tabs">
                    <button
                      type="button"
                      onClick={() => handlePaySelectionChange("full")}
                      className={`px-3 py-1 rounded text-[11px] cursor-pointer font-bold ${payType === "full" ? "bg-white/10 text-emerald-400" : "text-slate-400 hover:text-slate-250"}`}
                    >
                      مبلغ کامل قسط
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePaySelectionChange("custom")}
                      className={`px-3 py-1 rounded text-[11px] cursor-pointer font-bold ${payType === "custom" ? "bg-white/10 text-emerald-400" : "text-slate-400 hover:text-slate-250"}`}
                    >
                      پرداخت جزئی / مبلغ مقتضی
                    </button>
                  </div>
                </div>

                {payType === "full" ? (
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-bold">مبلغ تسویه مانده کامل:</span>
                    <strong className="text-emerald-400 text-sm font-sans font-extrabold pr-2">
                      {toPersianDigits(formatCurrency(selectedInst.amount - selectedInst.paidAmount))} تومان
                    </strong>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="مبلغ پرداختی به تومان را وارد کنید..."
                        value={amountInput}
                        onChange={(e) => {
                          setAmountInput(e.target.value);
                          if (errors.amount) setErrors(prev => ({ ...prev, amount: "" }));
                        }}
                        className="w-full bg-slate-900 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-3 text-sm text-slate-150 outline-none transition-all tracking-wide font-sans font-bold"
                      />
                      <div className="absolute left-3.5 top-3 text-slate-400 pointer-events-none text-xs font-bold">تومان</div>
                    </div>
                    {Number(amountInput) > 0 && (
                      <span className="text-[10px] text-slate-400 font-bold block">
                        معادل به حروف: {toPersianDigits(formatCurrency(Number(amountInput)))} تومان
                      </span>
                    )}
                  </div>
                )}
                {errors.amount && <span className="text-[10px] text-rose-400 font-bold block">{errors.amount}</span>}
              </div>
            )}

            {/* Inputs 4, 5, 6: Payment Date Selection */}
            <div className="space-y-3 p-4 bg-white/5 border border-white/10 rounded-xl" id="payment-date-selectors">
              <label className="text-xs font-bold text-slate-205 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-emerald-400" />
                تاریخ واقعی واریز / فیش پرداختی
              </label>
              
              <div className="grid grid-cols-3 gap-3">
                {/* Year Select */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 block font-bold">سال</span>
                  <select
                    value={payYear}
                    onChange={(e) => setPayYear(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 font-bold"
                  >
                    {yearChoices.map(y => (
                      <option key={y} value={y} className="bg-slate-950 text-slate-200">{toPersianDigits(y)}</option>
                    ))}
                  </select>
                </div>

                {/* Month Select */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 block font-bold">ماه</span>
                  <select
                    value={payMonth}
                    onChange={(e) => setPayMonth(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 font-bold"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                      <option key={m} value={m} className="bg-slate-950 text-slate-200">
                        {toPersianDigits(m)} - {getMonthName(m)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Day Select */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 block font-bold">روز</span>
                  <select
                    value={payDay}
                    onChange={(e) => setPayDay(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 font-bold"
                  >
                    {Array.from({ length: maxDaysForSelectedMonth }, (_, index) => index + 1).map(d => (
                      <option key={d} value={d} className="bg-slate-950 text-slate-350">{toPersianDigits(d)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">
                ثبت تاریخ واریز رسمی: <strong className="text-slate-205 font-sans font-bold">{toPersianDigits(paymentDateString)}</strong>
              </p>
            </div>

            {/* Inputs 7 & 8: Bank Tracking Ref Code & Personal notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 flex items-center gap-1.5">
                  <Hash className="h-3.5 w-3.5 text-slate-400" />
                  کد پیگیری تراکنش / شماره فیش
                </label>
                <input
                  type="text"
                  placeholder="مثال: ۹۸۱۲۳۴۵۶۷۸"
                  value={receiptNumber}
                  onChange={(e) => setReceiptNumber(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-bold font-sans"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  یادداشت یا بابت (بیمه، تسویه نهایی، و...)
                </label>
                <input
                  type="text"
                  placeholder="مثال: پرداخت شده از حساب ملت خانم علوی"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-bold"
                />
              </div>
            </div>

            {/* Actions: Save / Cancel */}
            <div className="flex items-center gap-3 border-t border-white/10 pt-5 justify-end" id="form-actions-footer">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-white/10 text-slate-355 hover:text-white hover:bg-white/10 text-xs font-bold transition-all cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 active:scale-95 text-white font-bold px-6 py-2.5 rounded-xl text-xs hover:shadow-lg transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                ثبت سند و اعمال در مانده حساب
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
