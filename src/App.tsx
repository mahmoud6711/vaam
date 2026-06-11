/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from "react";
import { LoanPlan, IndividualInstallment, LoanCategory } from "./types";
import { 
  getTodayJalaliStr, 
  toPersianDigits, 
  formatCurrency, 
  getTodayJalali,
  getMonthName
} from "./utils/jalali";
import { generateSampleData } from "./data/sampleData";
import DashboardStats from "./components/DashboardStats";
import GraphicalCharts from "./components/GraphicalCharts";
import FinancialReports from "./components/FinancialReports";
import AddLoanModal from "./components/AddLoanModal";
import LoanDetails from "./components/LoanDetails";
import RegisterPaymentModal from "./components/RegisterPaymentModal";
import LoginLock from "./components/LoginLock";
import { 
  Plus, 
  Coins, 
  FileText, 
  BarChart3, 
  Search, 
  SlidersHorizontal,
  FolderLock,
  Download,
  Upload,
  Calendar,
  Layers,
  CheckCircle,
  Clock,
  Trash2,
  RefreshCw,
  Bell,
  AlertOctagon,
  FileSpreadsheet,
  CreditCard
} from "lucide-react";

export default function App() {
  const [loans, setLoans] = useState<LoanPlan[]>([]);
  const [activeTab, setActiveTab] = useState<"dashboard" | "loans" | "reports">("dashboard");
  const [isLocked, setIsLocked] = useState<boolean>(() => {
    return !!localStorage.getItem("app_security_passcode");
  });
  
  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Selection/Modal states
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isResetWarningOpen, setIsResetWarningOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalPreSelectLoanId, setPaymentModalPreSelectLoanId] = useState<string | null>(null);
  const [paymentModalPreSelectInstallmentId, setPaymentModalPreSelectInstallmentId] = useState<string | null>(null);

  // Load from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem("installment_plans");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        
        // Autocorrect or heal any contaminated dates from previous broken year 3004 logic
        let needsHeal = false;
        if (Array.isArray(parsed)) {
          parsed.forEach((loan: any) => {
            if (loan.startDate && loan.startDate.startsWith("300")) needsHeal = true;
            loan.installments?.forEach((inst: any) => {
              if (inst.dueDate && inst.dueDate.startsWith("300")) needsHeal = true;
              if (inst.paymentDate && inst.paymentDate.startsWith("300")) needsHeal = true;
            });
          });
        }

        if (needsHeal) {
          const initial = generateSampleData();
          setLoans(initial);
          localStorage.setItem("installment_plans", JSON.stringify(initial));
        } else {
          setLoans(parsed);
        }
      } catch (e) {
        console.error("Error reading from localstorage", e);
        // Fallback to sample
        const initial = generateSampleData();
        setLoans(initial);
        localStorage.setItem("installment_plans", JSON.stringify(initial));
      }
    } else {
      // Lazy populating beautiful sample data
      const initial = generateSampleData();
      setLoans(initial);
      localStorage.setItem("installment_plans", JSON.stringify(initial));
    }
  }, []);

  // Today Shamsi title variables
  const todaySolarStr = useMemo(() => {
    return getTodayJalaliStr();
  }, []);

  const todaySolarObj = useMemo(() => {
    return getTodayJalali();
  }, []);

  // Filter loans list
  const filteredLoans = useMemo(() => {
    return loans.filter(loan => {
      const matchSearch = loan.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          (loan.notes && loan.notes.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchCategory = selectedCategory === "all" || loan.category === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [loans, searchTerm, selectedCategory]);

  // Selected Loan Plan object
  const selectedLoan = useMemo(() => {
    return loans.find(l => l.id === selectedLoanId) || null;
  }, [loans, selectedLoanId]);

  // Handle Save Loan (Adding modal)
  const handleSaveLoan = (newLoan: LoanPlan) => {
    setLoans(prev => {
      const updated = [newLoan, ...prev];
      localStorage.setItem("installment_plans", JSON.stringify(updated));
      return updated;
    });
    setIsAddModalOpen(false);
  };

  // Handle pay whole installment amount
  const handlePayInstallment = (loanId: string, instId: string, amount: number) => {
    setLoans(prev => {
      const updated = prev.map(loan => {
        if (loan.id !== loanId) return loan;
        
        const updatedInsts = loan.installments.map(inst => {
          if (inst.id !== instId) return inst;
          return {
            ...inst,
            paidAmount: amount,
            paymentDate: amount > 0 ? getTodayJalaliStr() : undefined
          };
        });

        return {
          ...loan,
          installments: updatedInsts
        };
      });

      localStorage.setItem("installment_plans", JSON.stringify(updated));
      return updated;
    });
  };

  // Handle update installment fields (partial payment dates, etc.)
  const handleUpdateInstallment = (loanId: string, instId: string, updatedFields: Partial<IndividualInstallment>) => {
    setLoans(prev => {
      const updated = prev.map(loan => {
        if (loan.id !== loanId) return loan;

        const updatedInsts = loan.installments.map(inst => {
          if (inst.id !== instId) return inst;
          return {
            ...inst,
            ...updatedFields
          };
        });

        return {
          ...loan,
          installments: updatedInsts
        };
      });

      localStorage.setItem("installment_plans", JSON.stringify(updated));
      return updated;
    });
  };

  // Handle open registration of payment with optional preloaded loans and installments
  const handleOpenPaymentModal = (loanId: string | null = null, installmentId: string | null = null) => {
    setPaymentModalPreSelectLoanId(loanId);
    setPaymentModalPreSelectInstallmentId(installmentId);
    setIsPaymentModalOpen(true);
  };

  // Handle saving registered payment
  const handleSaveRegisteredPayment = (
    loanId: string,
    installmentId: string,
    paidAmount: number,
    paymentDate: string,
    notes?: string
  ) => {
    handleUpdateInstallment(loanId, installmentId, {
      paidAmount,
      paymentDate,
      notes
    });
    setIsPaymentModalOpen(false);
  };

  // Handle deleting a whole loan plan
  const handleDeleteLoan = (loanId: string) => {
    setLoans(prev => {
      const updated = prev.filter(loan => loan.id !== loanId);
      localStorage.setItem("installment_plans", JSON.stringify(updated));
      return updated;
    });
    if (selectedLoanId === loanId) {
      setSelectedLoanId(null);
    }
  };

  // Backup data functions
  const handleExportBackup = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(loans, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `installment_tracker_backup_${todaySolarStr.replace(/\//g, "-")}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      alert("خطا در تهیه نسخه پشتیبان مکتوب.");
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          // simple validation checking if elements have id and instalments
          const isValid = parsed.every(item => item.id && item.title && Array.isArray(item.installments));
          if (isValid) {
            setLoans(parsed);
            localStorage.setItem("installment_plans", JSON.stringify(parsed));
            alert("داده‌ها با موفقیت بازیابی و بازنشانی شدند.");
          } else {
            alert("فرمت فایل پشتیبان معتبر نیست.");
          }
        }
      } catch (err) {
        alert("خطا در خواندن فایل پشتیبان. لطفاً فرمت فایل را بررسی کنید.");
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreSamples = () => {
    if (window.confirm("آیا مایلید کل اقساط فعلی حذف و مجدداً داده‌های نمونه بارگذاری شوند؟")) {
      const samples = generateSampleData();
      setLoans(samples);
      localStorage.setItem("installment_plans", JSON.stringify(samples));
      setIsResetWarningOpen(false);
    }
  };

  if (isLocked) {
    return <LoginLock onUnlock={() => setIsLocked(false)} />;
  }

  return (
    <div 
      className="min-h-screen text-slate-100 flex flex-col font-sans selection:bg-sky-500 selection:text-slate-950 pb-12"
      dir="rtl"
      id="installment-tracker-app-root"
    >
      
      {/* Top Header Navigation */}
      <header className="border-b border-white/10 bg-slate-950/40 sticky top-0 backdrop-blur-md z-30" id="global-header">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* App title and today widget */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-sky-500/15 rounded-xl text-sky-400 shrink-0 border border-sky-500/25">
              <Coins className="h-6 w-6 stroke-2 animate-pulse" />
            </div>
            <div className="text-right">
              <h1 className="text-lg font-extrabold text-slate-100 tracking-tight flex items-center gap-2">
                قسطبان
                <span className="text-[10px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">پنل مدیریت هوشمند اقساط</span>
              </h1>
              <p className="text-slate-400 text-xs mt-0.5 flex items-center gap-1">
                <Calendar className="h-3 w-3 text-sky-400/80" />
                امروز: <strong className="text-slate-200 font-sans">{toPersianDigits(todaySolarStr)}</strong> (برابر با {toPersianDigits(todaySolarObj.jd)} {getMonthName(todaySolarObj.jm)} {toPersianDigits(todaySolarObj.jy)})
              </p>
            </div>
          </div>

          {/* Export / Import & Add Controls */}
          <div className="flex flex-wrap items-center gap-2.5" id="header-tools-actions">
            
            {/* Manual lock button */}
            <button
              onClick={() => setIsLocked(true)}
              className="p-2 text-slate-350 hover:text-amber-400 hover:bg-white/5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="خروج و قفل امنیتی برنامه"
            >
              <FolderLock className="h-4 w-4 text-amber-500/80" />
              <span className="hidden md:inline">قفل مجدد</span>
            </button>

            {/* Reset mock data */}
            <button
              onClick={() => setIsResetWarningOpen(true)}
              className="p-2 text-slate-400 hover:text-rose-450 hover:bg-white/5 rounded-xl transition-all cursor-pointer"
              title="بارگذاری داده‌های فرضی"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {/* Import Backup */}
            <label className="p-2 text-slate-300 hover:text-emerald-450 hover:bg-white/5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold">
              <Upload className="h-4 w-4" />
              <span className="hidden md:inline">ورود پشتیبان</span>
              <input 
                type="file" 
                accept=".json" 
                onChange={handleImportBackup} 
                className="hidden" 
              />
            </label>

            {/* Export Backup */}
            <button
              onClick={handleExportBackup}
              className="p-2 text-slate-300 hover:text-indigo-400 hover:bg-white/5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold"
              title="پشتیبان‌گیری مکتوب"
            >
              <Download className="h-4 w-4" />
              <span className="hidden md:inline">خروجی پشتیبان</span>
            </button>

            {/* Register Payment Button */}
            <button
              onClick={() => handleOpenPaymentModal()}
              className="flex items-center gap-1.5 bg-gradient-to-r from-emerald-500 to-teal-550 hover:opacity-90 active:scale-95 text-white text-xs font-extrabold px-4.5 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer"
            >
              <CreditCard className="h-4 w-4 stroke-[2.5]" />
              ثبت پرداخت قسط
            </button>

            {/* Register New Loan Button */}
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-1.5 bg-gradient-to-r from-sky-500 to-indigo-500 hover:opacity-90 active:scale-95 text-white text-xs font-extrabold px-4.5 py-2.5 rounded-xl shadow-lg transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              ثبت اقساط جدید
            </button>

          </div>
        </div>
      </header>

      {/* Main Body container */}
      <main className="max-w-7xl mx-auto px-4 py-6 space-y-7 flex-1 w-full" id="global-body-container">
        
        {/* Navigation Tabs (داشبورد / لیست دوره‌ها / گزارش ماهانه) */}
        <div className="flex justify-between items-center bg-white/5 p-1.5 rounded-2xl border border-white/10 shadow-lg" id="main-navigation-panel">
          
          <nav className="flex space-x-1 space-x-reverse text-xs md:text-sm font-bold" id="main-tabs">
            <button
              onClick={() => setActiveTab("dashboard")}
              className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl transition-all cursor-pointer ${activeTab === "dashboard" ? "bg-white/10 text-sky-400 shadow-md border border-white/10" : "text-slate-400 hover:text-slate-200"}`}
            >
              <BarChart3 className="h-4 w-4" />
              داشبورد مالی
            </button>
            
            <button
              onClick={() => setActiveTab("loans")}
              className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl transition-all cursor-pointer ${activeTab === "loans" ? "bg-white/10 text-sky-400 shadow-md border border-white/10" : "text-slate-400 hover:text-slate-200"}`}
            >
              <Layers className="h-4 w-4" />
              لیست وام‌ها
              <span className="font-sans text-[10px] bg-white/10 border border-white/10 text-slate-300 px-1.5 py-0.5 rounded-full">
                {toPersianDigits(loans.length)}
              </span>
            </button>
            
            <button
              onClick={() => setActiveTab("reports")}
              className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl transition-all cursor-pointer ${activeTab === "reports" ? "bg-white/10 text-sky-400 shadow-md border border-white/10" : "text-slate-400 hover:text-slate-200"}`}
            >
              <FileSpreadsheet className="h-4 w-4" />
              گزارشات فصلی و ماهیانه
            </button>
          </nav>

          <span className="hidden sm:inline-block text-[10px] text-slate-400 font-medium font-sans px-3">
            پشتیبان‌گیری خودکار در مرورگر
          </span>
        </div>

        {/* Dynamic Tab Workspace Viewports */}
        
        {/* VIEW 1: Dashboard Dashboard & Charts */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-fade-in" id="dashboard-tab-view">
            
            {/* Top alerts and simple widgets */}
            <DashboardStats 
              loans={loans} 
              onSelectLoan={(id) => {
                setSelectedLoanId(id);
              }}
              onPayInstallment={handlePayInstallment}
              onOpenPaymentModal={handleOpenPaymentModal}
            />

            {/* Realtime graphical charts */}
            <GraphicalCharts loans={loans} />
            
          </div>
        )}

        {/* VIEW 2: List of all Installment Courses */}
        {activeTab === "loans" && (
          <div className="space-y-6 animate-fade-in" id="courses-list-tab-view">
            
            {/* Filter/Search Bar */}
            <div className="glass-card p-4 rounded-2xl flex flex-col md:flex-row gap-4 items-center justify-between" id="search-filter-controls">
              
              {/* Search box */}
              <div className="relative w-full md:max-w-md">
                <input
                  type="text"
                  placeholder="جستجو در بین عنوان وام‌ها، اقساط یا یادداشت‌ها..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-white/3 border border-white/10 text-sm rounded-xl py-2.5 pr-10 pl-4 text-slate-100 outline-none focus:border-sky-500 focus:bg-white/8 transition-all"
                />
                <Search className="absolute right-3.5 top-3.5 h-4 w-4 text-slate-400" />
              </div>

              {/* Category buttons filters */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs w-full md:w-auto" id="category-scroller">
                <span className="text-slate-400 ml-1.5">فیلتر موضوعی:</span>
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${selectedCategory === "all" ? "bg-sky-500/20 text-sky-400 font-bold border border-sky-500/35" : "bg-white/3 border border-white/8 text-slate-400 hover:text-slate-200"}`}
                >
                  همه دوره‌ها
                </button>
                {["وام بانکی", "خرید اقساطی", "قرض‌الحسنه", "اجاره مسکن", "خرید خودرو", "سایر"].map(cat => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${selectedCategory === cat ? "bg-sky-500/20 text-sky-400 font-bold border border-sky-500/35" : "bg-white/3 border border-white/8 text-slate-400 hover:text-slate-200"}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

            </div>

            {/* Courses Visual Grid */}
            {filteredLoans.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="loans-cards-grid">
                {filteredLoans.map(loan => {
                  
                  // Calculate paid stats
                  let paidAmount = 0;
                  let clearedCount = 0;
                  let overdueCount = 0;

                  loan.installments.forEach(inst => {
                    paidAmount += inst.paidAmount;
                    if (inst.paidAmount >= inst.amount) {
                      clearedCount++;
                    } else if (todaySolarStr > inst.dueDate) {
                      overdueCount++;
                    }
                  });

                  const remainingAmount = loan.totalAmount - paidAmount;
                  const percent = Math.round(loan.totalAmount ? (paidAmount / loan.totalAmount) * 100 : 0);
                  const isFinished = clearedCount === loan.installmentsCount;

                  return (
                    <div 
                      key={loan.id}
                      onClick={() => setSelectedLoanId(loan.id)}
                      className="glass-card hover:border-sky-500/40 hover:-translate-y-1 rounded-2xl p-5 transition-all duration-305 cursor-pointer shadow-xl select-none group flex flex-col justify-between h-56"
                      id={`loan-card-${loan.id}`}
                    >
                      <div className="space-y-3">
                        {/* Header of loan card */}
                        <div className="flex items-start justify-between">
                          <div>
                            <span className="text-[9px] font-bold text-sky-400 bg-sky-500/10 px-2 py-0.5 rounded-full mb-1 inline-block border border-sky-500/20">
                              {loan.category}
                            </span>
                            <h3 className="text-sm font-bold text-slate-205 group-hover:text-white transition-colors">
                              {loan.title}
                            </h3>
                          </div>
                          <span className="text-[10px] text-slate-400 bg-white/5 font-sans px-2 py-1 rounded border border-white/10">
                            {toPersianDigits(loan.installmentsCount)} قسط
                          </span>
                        </div>

                        {/* Financial figures */}
                        <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                          <div>
                            <span className="text-[10px] text-slate-400 block">مبلغ کل وام</span>
                            <span className="font-bold text-slate-200 font-sans mt-0.5 block">{toPersianDigits(formatCurrency(loan.totalAmount))} ت</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block">مابقی مانده</span>
                            <span className="font-bold text-rose-400 font-sans mt-0.5 block">{toPersianDigits(formatCurrency(remainingAmount))} ت</span>
                          </div>
                        </div>
                      </div>

                      {/* Footer tracking values and visual progress */}
                      <div className="space-y-3 pt-4 border-t border-white/5 mt-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            {isFinished ? (
                              <span className="text-emerald-400 font-semibold flex items-center gap-1">تسویه شده</span>
                            ) : overdueCount > 0 ? (
                              <span className="text-rose-400 font-semibold inline-block animate-pulse">{toPersianDigits(overdueCount)} قسط معوق</span>
                            ) : (
                              <span>تسویه: {toPersianDigits(clearedCount)} از {toPersianDigits(loan.installmentsCount)} قسط</span>
                            )}
                          </span>
                          <span className="font-bold font-sans text-slate-300">{toPersianDigits(percent)}%</span>
                        </div>

                        {/* Mini progress slider */}
                        <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden border border-white/10">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${isFinished ? "bg-emerald-500" : "bg-gradient-to-r from-sky-400 to-indigo-500"}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-20 bg-white/5 border border-white/10 rounded-2xl text-slate-400 space-y-4" id="empty-lessons-state">
                <Coins className="h-12 w-12 text-slate-600 mx-auto stroke-1" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-300">هیچ دوره اقساطی پیدا نشد!</h4>
                  <p className="text-xs text-slate-500">می‌توانید با دکمه بالا یک دوره اقساط جدید برای خود بسازید یا داده ثبتی را تغییر دهید.</p>
                </div>
              </div>
            )}

          </div>
        )}

        {/* VIEW 3: Monthly Aggregate Reports */}
        {activeTab === "reports" && (
          <div className="animate-fade-in" id="reports-tab-view">
            <FinancialReports 
              loans={loans} 
              onOpenLoanDetails={(id) => setSelectedLoanId(id)}
              onPayInstallment={handlePayInstallment}
            />
          </div>
        )}

      </main>

      {/* FOOTER credit lines */}
      <footer className="text-center text-[11px] text-zinc-600 mt-12 space-y-1" id="global-footer">
        <p>بهینه‌سازی شده با تقویم خورشیدی جلالی برای سررسیدهای دقیق بانکی</p>
        <p>اطلاعات شما به صورت امن در خود مرورگر و به شکل کاملاً آفلاین نگهداری می‌شود.</p>
      </footer>

      {/* MODAL 1: Add New Loan Plan Modal */}
      {isAddModalOpen && (
        <AddLoanModal 
          onClose={() => setIsAddModalOpen(false)} 
          onSave={handleSaveLoan} 
        />
      )}

      {/* MODAL 2: View & Edit Loan Schedule Drawer */}
      {selectedLoanId && selectedLoan && (
        <LoanDetails
          loan={selectedLoan}
          onClose={() => setSelectedLoanId(null)}
          onDeleteLoan={handleDeleteLoan}
          onUpdateInstallment={handleUpdateInstallment}
        />
      )}

      {/* MODAL 2.5: Register Payment Dialogue Modal */}
      {isPaymentModalOpen && (
        <RegisterPaymentModal
          loans={loans}
          onClose={() => setIsPaymentModalOpen(false)}
          onSavePayment={handleSaveRegisteredPayment}
          initialLoanId={paymentModalPreSelectLoanId}
          initialInstallmentId={paymentModalPreSelectInstallmentId}
        />
      )}

      {/* MODAL 3: Reset Samples confirmation popup */}
      {isResetWarningOpen && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50 font-sans animate-fade-in" id="reset-modal">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-md p-6 space-y-5 text-right">
            <div className="flex items-center gap-3 border-b border-zinc-900 pb-3 text-rose-500">
              <AlertOctagon className="h-5 w-5 shrink-0" />
              <h3 className="text-sm font-bold">هشدار بازنشانی تنظیمات و اطلاعات فرضی</h3>
            </div>
            
            <p className="text-xs text-zinc-400 leading-relaxed">
              با تایید این گزینه، کل داده‌ها و قسط‌های ثبت شده تا الان به صورت کامل پاک شده و دوره قسط‌های نمونه (وام خودرو، لپتاپ و مسکن) جایگزین خواهد شد.
              <br />
              آیا تمایل دارید اطلاعات نمونه بارگذاری شوند؟
            </p>

            <div className="flex items-center gap-2.5 justify-end pt-2">
              <button
                onClick={() => setIsResetWarningOpen(false)}
                className="px-4 py-2 border border-zinc-800 rounded-xl text-xs font-bold text-zinc-400 hover:text-white"
              >
                انصراف
              </button>
              <button
                onClick={handleRestoreSamples}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 py-2 rounded-xl text-xs active:scale-95 transition-all"
              >
                بله، بازنشانی اقساط نمونه
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

