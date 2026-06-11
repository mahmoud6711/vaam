/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { LoanPlan, LoanCategory, IndividualInstallment } from "../types";
import { 
  getTodayJalali, 
  getMonthNamesList, 
  addJalaliMonths, 
  formatCurrency, 
  toPersianDigits 
} from "../utils/jalali";
import { X, Plus, Calendar, Coins, Settings, HelpCircle, Check, Info } from "lucide-react";

interface AddLoanModalProps {
  onClose: () => void;
  onSave: (loan: LoanPlan) => void;
}

const CATEGORIES: LoanCategory[] = [
  "وام بانکی",
  "خرید اقساطی",
  "قرض‌الحسنه",
  "اجاره مسکن",
  "خرید خودرو",
  "سایر"
];

export default function AddLoanModal({ onClose, onSave }: AddLoanModalProps) {
  const today = getTodayJalali();

  // Inputs
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<LoanCategory>("وام بانکی");
  const [totalAmount, setTotalAmount] = useState<number>(12000000);
  const [installmentsCount, setInstallmentsCount] = useState<number>(12);
  const [notes, setNotes] = useState("");

  // Shamsi Date selectors
  const [startYear, setStartYear] = useState<number>(today.jy);
  const [startMonth, setStartMonth] = useState<number>(today.jm);
  const [startDay, setStartDay] = useState<number>(today.jd);

  // Errors state
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const monthNames = getMonthNamesList();

  // Year choices from currentYear - 3 to currentYear + 8
  const yearChoices = useMemo(() => {
    const list = [];
    for (let y = today.jy - 3; y <= today.jy + 8; y++) {
      list.push(y);
    }
    return list;
  }, [today.jy]);

  // Handle month length constraint: some months only have 30 or 29 days
  const maxDaysForSelectedMonth = useMemo(() => {
    if (startMonth <= 6) return 31;
    if (startMonth <= 11) return 30;
    // Esfand checker (leap years, approximate)
    const isLeap = (startYear - 979) % 33 % 4 === 0; // standard estimation
    return isLeap ? 30 : 29;
  }, [startYear, startMonth]);

  useEffect(() => {
    if (startDay > maxDaysForSelectedMonth) {
      setStartDay(maxDaysForSelectedMonth);
    }
  }, [maxDaysForSelectedMonth, startDay]);

  const startDateString = `${startYear}/${String(startMonth).padStart(2, "0")}/${String(startDay).padStart(2, "0")}`;

  // Calculated per installment
  const calculatedAmountPerInstallment = useMemo(() => {
    if (!totalAmount || !installmentsCount) return 0;
    return Math.round(totalAmount / installmentsCount);
  }, [totalAmount, installmentsCount]);

  // Real-time interactive schedule generator preview
  const generatedInstallmentsPreview = useMemo(() => {
    if (!installmentsCount || installmentsCount <= 0) return [];
    
    const previewList = [];
    const baseDate = startDateString;
    
    for (let i = 0; i < Math.min(installmentsCount, 120); i++) {
      const dueDate = addJalaliMonths(baseDate, i);
      previewList.push({
        index: i + 1,
        dueDate,
        amount: calculatedAmountPerInstallment
      });
    }
    return previewList;
  }, [startDateString, installmentsCount, calculatedAmountPerInstallment]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!title.trim()) {
      newErrors.title = "لطفاً عنوان وام یا قسط را وارد کنید.";
    }
    if (!totalAmount || totalAmount <= 0) {
      newErrors.totalAmount = "مبلغ کل وام باید بیشتر از صفر باشد.";
    }
    if (!installmentsCount || installmentsCount <= 0) {
      newErrors.installmentsCount = "تعداد اقساط باید حداقل ۱ قسط باشد.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      // scroll to top of modal form
      return;
    }

    // Generate individual installments array
    const loanId = "loan-" + Date.now();
    const finalInstallments: IndividualInstallment[] = generatedInstallmentsPreview.map(p => ({
      id: `${loanId}-inst-${p.index}`,
      loanId,
      index: p.index,
      dueDate: p.dueDate,
      amount: p.amount,
      paidAmount: 0 // starting unpaid
    }));

    const newPlan: LoanPlan = {
      id: loanId,
      title: title.trim(),
      category,
      totalAmount,
      installmentsCount,
      startDate: startDateString,
      interval: "monthly",
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
      installments: finalInstallments
    };

    onSave(newPlan);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-[6px] flex items-center justify-center p-4 z-50 font-sans animate-fade-in" id="add-loan-modal">
      <div 
        className="glass-card border border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
        id="add-loan-form-box"
      >
        
        {/* Header */}
        <div className="p-5 border-b border-white/10 bg-white/5 flex justify-between items-center text-right">
          <div className="flex items-center gap-2">
            <Coins className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-bold text-slate-100">ثبت دوره اقساط جدید</h3>
          </div>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-white/5 p-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body Scrollable */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-right">
          <form onSubmit={handleSubmit} className="space-y-6" id="loan-form">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="form-grid-top">
              {/* Title */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 block">عنوان وام / قسط <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  placeholder="مثال: وام مسکن مهر، قسط تبلت دیجی‌کالا"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errors.title) setErrors(prev => ({ ...prev, title: "" }));
                  }}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:bg-white/10 hover:border-white/20 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition-all placeholder:text-slate-500 font-bold"
                />
                {errors.title && <span className="text-[10px] text-rose-400 font-bold block">{errors.title}</span>}
              </div>

              {/* Category */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 block">دسته‌بندی موضوعی</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as LoanCategory)}
                  className="w-full bg-slate-900 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-3 py-3 text-sm text-slate-100 outline-none transition-all font-bold"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat} className="bg-slate-950 text-slate-200">{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5" id="form-grid-mid">
              {/* Total Amount */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 block">مبلغ کل اقساط (تومان یا ریال) <span className="text-rose-500">*</span></label>
                <div className="relative">
                  <input
                    type="number"
                    value={totalAmount || ""}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setTotalAmount(val);
                      if (errors.totalAmount) setErrors(prev => ({ ...prev, totalAmount: "" }));
                    }}
                    className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:bg-white/10 hover:border-white/20 rounded-xl pl-4 pr-14 py-3 text-sm text-slate-100 outline-none transition-all tracking-wide font-sans font-bold"
                  />
                  <div className="absolute right-3.5 top-3 text-slate-400 pointer-events-none text-xs font-bold">تومان</div>
                </div>
                {totalAmount > 0 && (
                  <span className="text-[10px] text-slate-400 font-bold block">
                    معادل: {toPersianDigits(formatCurrency(totalAmount))} تومان
                  </span>
                )}
                {errors.totalAmount && <span className="text-[10px] text-rose-400 font-bold block">{errors.totalAmount}</span>}
              </div>

              {/* Installments Count */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-350 block">تعداد کل اقساط (تعداد ماه‌ها) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={installmentsCount || ""}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setInstallmentsCount(val);
                    if (errors.installmentsCount) setErrors(prev => ({ ...prev, installmentsCount: "" }));
                  }}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:bg-white/10 hover:border-white/20 rounded-xl px-4 py-3 text-sm text-slate-100 outline-none transition-all font-sans font-bold"
                />
                {errors.installmentsCount && <span className="text-[10px] text-rose-400 font-bold block">{errors.installmentsCount}</span>}
              </div>
            </div>

            {/* Jalali Start Date Selector */}
            <div className="space-y-3 p-4 bg-white/5 border border-white/10 rounded-xl animate-fade-in" id="start-date-selectors">
              <label className="text-xs font-bold text-slate-205 flex items-center gap-1.5">
                <Calendar className="h-4 w-4 text-emerald-400" />
                تاریخ شروع پرداخت اقساط (اولین قسط)
              </label>
              
              <div className="grid grid-cols-3 gap-3">
                {/* Year Select */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 block font-bold">سال</span>
                  <select
                    value={startYear}
                    onChange={(e) => setStartYear(Number(e.target.value))}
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
                    value={startMonth}
                    onChange={(e) => setStartMonth(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 font-bold"
                  >
                    {monthNames.map((name, idx) => (
                      <option key={idx + 1} value={idx + 1} className="bg-slate-950 text-slate-200">
                        {toPersianDigits(idx + 1)} - {name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Day Select */}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 block font-bold">روز</span>
                  <select
                    value={startDay}
                    onChange={(e) => setStartDay(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-2 py-2 text-xs text-slate-100 outline-none focus:border-emerald-500 font-bold"
                  >
                    {Array.from({ length: maxDaysForSelectedMonth }, (_, index) => index + 1).map(d => (
                      <option key={d} value={d} className="bg-slate-950 text-slate-300">{toPersianDigits(d)}</option>
                    ))}
                  </select>
                </div>
              </div>
              <p className="text-[10px] text-slate-400">تاریخ شروع انتخاب شده: <strong className="text-slate-205 font-sans font-bold">{toPersianDigits(startDateString)}</strong></p>
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-350 block">توضیحات و یادداشت‌ها (اختیاری)</label>
              <textarea
                rows={2}
                placeholder="جزئیات تکمیلی، شماره حساب پرداخت، ضامن یا شرایط دیگر..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:bg-white/10 hover:border-white/20 rounded-xl px-4 py-2.5 text-sm text-slate-100 outline-none transition-all placeholder:text-slate-500 resize-none font-bold"
              />
            </div>

            {/* Interactive Generated Plan Preview */}
            {generatedInstallmentsPreview.length > 0 && (
              <div className="space-y-3" id="installments-preview">
                <div className="flex justify-between items-center bg-white/5/10 border-b border-white/10 pb-2">
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 font-bold">
                    <Info className="h-3 w-3 inline text-emerald-400" /> مبالغ و سررسیدها در پیش‌نمایش به صورت خودکار گرد شده‌اند.
                  </span>
                  <h4 className="text-xs font-bold text-slate-205">پیش‌نمایش زمان‌بندی اقساط ({toPersianDigits(generatedInstallmentsPreview.length)} قسط)</h4>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-40 overflow-y-auto pr-1" id="preview-pills-list">
                  {generatedInstallmentsPreview.map(p => (
                    <div 
                      key={p.index}
                      className="bg-white/5 border border-white/5 rounded-xl p-2.5 flex items-center justify-between text-right font-sans hover:bg-white/10 transition-all duration-200"
                    >
                      <div className="text-[10px] text-slate-405 shrink-0 select-none font-bold">#{toPersianDigits(p.index)}</div>
                      <div className="text-right">
                        <div className="text-[11px] font-bold text-slate-205 tracking-tight">{toPersianDigits(p.dueDate)}</div>
                        <div className="text-[10px] text-slate-350 font-bold font-sans mt-0.5">{toPersianDigits(formatCurrency(p.amount))} تومان</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Actions Submit / Cancel */}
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
                ثبت دوره اقساط و ایجاد زمان‌بندی
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
