/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import { LoanPlan } from "../types";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  AreaChart,
  Area
} from "recharts";
import { 
  formatCurrency, 
  toPersianDigits, 
  getMonthName, 
  getTodayJalali 
} from "../utils/jalali";
import { BarChart3, PieChart as PieIcon, Coins } from "lucide-react";

interface GraphicalChartsProps {
  loans: LoanPlan[];
}

export default function GraphicalCharts({ loans }: GraphicalChartsProps) {
  const today = getTodayJalali();

  // Color constants for sleek branding
  const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#14b8a6"];
  const GRADIENTS = {
    paid: ["#10b981", "#059669"],
    due: ["#f59e0b", "#d97706"],
    remaining: ["#f43f5e", "#e11d48"]
  };

  // 1. Calculate Monthly installments timeline (Farsi months)
  const monthlyBarData = useMemo(() => {
    const monthAccumulator: { [key: string]: { monthName: string; monthVal: number; year: number; due: number; paid: number } } = {};
    
    // Default initialize next 6 solar months to guarantee smooth charts even if empty
    for (let i = 0; i < 6; i++) {
      let m = today.jm + i;
      let y = today.jy;
      if (m > 12) {
        y += 1;
        m = m - 12;
      }
      const mStr = `${y}/${String(m).padStart(2, "0")}`;
      monthAccumulator[mStr] = {
        monthName: `${getMonthName(m)} ${toPersianDigits(y)}`,
        monthVal: m,
        year: y,
        due: 0,
        paid: 0
      };
    }

    // Populate actual loan schedule values
    loans.forEach(loan => {
      loan.installments.forEach(inst => {
        const parts = inst.dueDate.split("/");
        if (parts.length >= 2) {
          const key = `${parts[0]}/${parts[1]}`;
          if (!monthAccumulator[key]) {
            const m = Number(parts[1]);
            const y = Number(parts[0]);
            monthAccumulator[key] = {
              monthName: `${getMonthName(m)} ${toPersianDigits(y)}`,
              monthVal: m,
              year: y,
              due: 0,
              paid: 0
            };
          }
          monthAccumulator[key].due += inst.amount;
          monthAccumulator[key].paid += inst.paidAmount;
        }
      });
    });

    // Convert to sorted array
    return Object.keys(monthAccumulator)
      .sort((a, b) => a.localeCompare(b))
      .map(key => {
        const item = monthAccumulator[key];
        return {
          key,
          name: item.monthName,
          // Convert values for the graph to Millions for clean scale and display digits
          "قسط کل": item.due,
          "مبلغ پرداخت شده": item.paid,
          "مانده بدهی": Math.max(0, item.due - item.paid)
        };
      })
      .slice(0, 8); // Display maximum 8 months of timeline for perfect density
  }, [loans, today]);

  // 2. Parse Loan Category Distribution
  const categoryPieData = useMemo(() => {
    const catSum: { [key: string]: number } = {};
    loans.forEach(loan => {
      const remaining = loan.installments.reduce((acc, inst) => acc + (inst.amount - inst.paidAmount), 0);
      if (remaining > 0) {
        catSum[loan.category] = (catSum[loan.category] || 0) + remaining;
      }
    });

    return Object.entries(catSum).map(([key, value]) => ({
      name: key,
      value
    }));
  }, [loans]);

  // 3. Overall ratio (Paid vs Remaining)
  const totalsData = useMemo(() => {
    let total = 0;
    let paid = 0;
    loans.forEach(loan => {
      total += loan.totalAmount;
      loan.installments.forEach(inst => {
        paid += inst.paidAmount;
      });
    });
    const remaining = Math.max(0, total - paid);
    return [
      { name: "پرداخت شده", value: paid, color: "#10b981" },
      { name: "مانده بدهی کلی", value: remaining, color: "#f43f5e" }
    ];
  }, [loans]);

  // Total summary formatting helpers
  const totalFinancials = useMemo(() => {
    let total = 0;
    let paid = 0;
    loans.forEach(loan => {
      total += loan.totalAmount;
      loan.installments.forEach(inst => {
        paid += inst.paidAmount;
      });
    });
    return {
      total,
      paid,
      remaining: total - paid,
      paidPercent: total ? Math.round((paid / total) * 100) : 0
    };
  }, [loans]);

  // Custom visual components for Recharts tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-zinc-950 border border-zinc-800 p-3 rounded-xl shadow-2xl text-right text-xs space-y-2">
          <p className="font-bold text-zinc-200 border-b border-zinc-900 pb-1 mb-1">{label}</p>
          {payload.map((entry: any, idx: number) => (
            <p key={idx} style={{ color: entry.color }} className="font-medium font-sans">
              {entry.name}: {toPersianDigits(formatCurrency(entry.value))} تومان
            </p>
          ))}
        </div>
      );
    };
    return null;
  };

  const hasTimelineData = monthlyBarData.some(d => d["قسط کل"] > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="graphical-charts-container">
      
      {/* 1. Monthly Due vs Paid (Bar Chart) */}
      <div 
        className="lg:col-span-2 glass-card hover:border-white/15 transition-all duration-300 rounded-2xl p-5 flex flex-col justify-between"
        id="monthly-chart-box"
      >
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-500/15 text-indigo-400 rounded-lg border border-indigo-500/20">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-100 font-sans">تحلیل ماهانه بازپرداخت‌ها</h4>
              <p className="text-slate-400 text-[10px] mt-0.5">وضعیت کل بدهی سررسید شده در مقابل پرداختی‌های موفق</p>
            </div>
          </div>
          <div className="flex gap-4 text-[10px] font-medium text-slate-350">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" /> پرداخت شده
            </span>
            <span className="flex items-center gap-1.5 font-sans">
              <span className="h-2 w-2 rounded-full bg-amber-500 inline-block" /> سررسید کل
            </span>
          </div>
        </div>

        <div className="h-64 w-full font-sans" id="timeline-chart">
          {hasTimelineData ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyBarData} margin={{ top: 10, right: -15, left: -25, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  stroke="#94a3b8" 
                  fontSize={10} 
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis 
                  stroke="#94a3b8" 
                  fontSize={9} 
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => toPersianDigits(val >= 1000000 ? `${(val / 1000000).toFixed(1)}M` : formatCurrency(val))}
                />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="قسط کل" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={30} />
                <Bar dataKey="مبلغ پرداخت شده" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={30} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-slate-450 text-xs">
              <BarChart3 className="h-10 w-10 text-slate-650 mb-2 stroke-1" />
              تراکنش سررسید شده یا بدهی پیش‌رو برای رسم نمودار در بازه انتخابی وجود ندارد.
            </div>
          )}
        </div>
      </div>

      {/* 2. Total Paid vs Outstanding Ratio & Category Distribution */}
      <div 
        className="glass-card hover:border-white/15 transition-all duration-300 rounded-2xl p-5 flex flex-col justify-between"
        id="distribution-charts-box"
      >
        <div className="flex items-center gap-2 mb-4">
          <div className="p-1.5 bg-emerald-500/15 text-emerald-400 rounded-lg border border-emerald-500/20">
            <PieIcon className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-100">سهم پرداختی و دسته‌بندی</h4>
            <p className="text-slate-400 text-[10px] mt-0.5">مانده بدهی به تفکیک دسته‌ها و نسبت تسویه</p>
          </div>
        </div>

        {/* Tab content inside custom display */}
        <div className="flex-1 flex flex-col justify-center items-center py-2" id="pie-charts-canvas">
          {totalFinancials.total > 0 ? (
            <div className="relative w-full h-44 flex items-center justify-center font-sans">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Pie
                    data={categoryPieData.length > 0 ? categoryPieData : [{ name: "بدون بدهی جاری", value: 1 }]}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {categoryPieData.length > 0 ? (
                      categoryPieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))
                    ) : (
                      <Cell fill="rgba(255,255,255,0.06)" />
                    )}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center justify-center" id="pie-center-percentage">
                <span className="text-2xl font-bold text-emerald-400 tracking-tight text-glow">
                  {toPersianDigits(totalFinancials.paidPercent)}%
                </span>
                <span className="text-[9px] text-slate-400 font-sans mt-0.5 font-bold">کل مبالغ تسویه شده</span>
              </div>
            </div>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-slate-450 text-xs py-8">
              <Coins className="h-10 w-10 text-slate-600 mb-2 stroke-1" />
              اطلاعاتی برای محاسبه نسبت‌های بدهی یافت نشد.
            </div>
          )}
        </div>

        {/* Category Legend list (لیست دسته‌بندی‌ها با رنگ) */}
        <div className="mt-4 pt-3 border-t border-white/5 space-y-2 text-[11px] font-sans" id="pie-legend">
          {categoryPieData.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 max-h-24 overflow-y-auto pr-1">
              {categoryPieData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-slate-350 font-sans">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="h-2 w-2 rounded-full inline-block shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="text-slate-205 font-bold font-sans">{toPersianDigits(formatCurrency(item.value))} ت</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-slate-400 italic text-[10px]">
              دسته پرداخت‌نشده‌ای یافت نشد (بدهی جاری صفر)
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
