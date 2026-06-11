/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Lock, 
  Unlock, 
  KeyRound, 
  ShieldQuestion, 
  CheckCircle, 
  AlertCircle, 
  Plus, 
  Eye, 
  EyeOff,
  Coins
} from "lucide-react";
import { toPersianDigits } from "../utils/jalali";

interface LoginLockProps {
  onUnlock: () => void;
}

const SECURITY_QUESTIONS = [
  "نام اولین معلم دوران دبستان شما چیست؟",
  "نام شهر محل تولد شما چیست؟",
  "نام اولین حیوان خانگی یا پرنده خاطره‌انگیز شما چیست؟",
  "نام غذای سنتی مورد علاقه شما چیست؟",
  "نام بهترین دوست صمیمی دوران کودکی شما چیست؟"
];

export default function LoginLock({ onUnlock }: LoginLockProps) {
  // Authentication states
  const [hasPasswordKey, setHasPasswordKey] = useState<boolean>(false);
  const [currentFlow, setCurrentFlow] = useState<"login" | "setup" | "recover" | "reset">("login");
  
  // Inputs
  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  
  // Setup flow inputs
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [selectedQuestion, setSelectedQuestion] = useState<string>(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState<string>("");
  
  // Recovery inputs
  const [recoveryQuestion, setRecoveryQuestion] = useState<string>("");
  const [recoveryAnswerInput, setRecoveryAnswerInput] = useState<string>("");
  
  // System feedback
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [successMsg, setSuccessMsg] = useState<string>("");

  useEffect(() => {
    const savedPassword = localStorage.getItem("app_security_passcode");
    if (!savedPassword) {
      setHasPasswordKey(false);
      setCurrentFlow("setup");
    } else {
      setHasPasswordKey(true);
      setCurrentFlow("login");
      // Read security question as well
      const savedQuestion = localStorage.getItem("app_security_question") || SECURITY_QUESTIONS[0];
      setRecoveryQuestion(savedQuestion);
    }
  }, []);

  // Submit Password for login
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    
    if (!password) {
      setErrorMsg("لطفاً رمز عبور را وارد نمایید.");
      return;
    }

    const savedPassword = localStorage.getItem("app_security_passcode");
    if (savedPassword === password.trim()) {
      setSuccessMsg("خوش آمدید! رمز عبور تایید شد.");
      setTimeout(() => {
        onUnlock();
      }, 600);
    } else {
      setErrorMsg("رمز عبور وارد شده صحیح نمی‌باشد. دوباره تلاش کنید.");
      setPassword("");
    }
  };

  // Setup Flow Submission
  const handleSetupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword.length < 4) {
      setErrorMsg("رمز عبور باید حداقل ۴ رقم یا کاراکتر باشد.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("رمز عبورهای وارد شده با یکدیگر تطابق ندارند.");
      return;
    }

    if (!securityAnswer.trim()) {
      setErrorMsg("لطفاً پاسخ سوال امنیتی را جهت بازیابی آتی وارد فرمایید.");
      return;
    }

    // Save configuration
    localStorage.setItem("app_security_passcode", newPassword.trim());
    localStorage.setItem("app_security_question", selectedQuestion);
    localStorage.setItem("app_security_answer", securityAnswer.trim().toLowerCase());
    
    setSuccessMsg("صندوق امنیت اپلیکیشن با موفقیت راه‌اندازی شد!");
    setHasPasswordKey(true);
    
    setTimeout(() => {
      onUnlock();
    }, 1000);
  };

  // Initiate Recovery
  const handleRecoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    
    if (!recoveryAnswerInput.trim()) {
      setErrorMsg("لطفاً پاسخ سوال امنیتی را وارد نمایید.");
      return;
    }

    const savedAnswer = localStorage.getItem("app_security_answer") || "";
    if (savedAnswer === recoveryAnswerInput.trim().toLowerCase()) {
      setSuccessMsg("پاسخ درست است! شما اکنون می‌توانید رمز عبور جدیدی تنظیم کنید.");
      setTimeout(() => {
        setCurrentFlow("reset");
        setSuccessMsg("");
      }, 1200);
    } else {
      setErrorMsg("پاسخ وارد شده نادرست است. لطفاً تلفظ یا جواب را مجدد بررسی کنید.");
    }
  };

  // Reset password after successful recovery
  const handleResetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (newPassword.length < 4) {
      setErrorMsg("رمز عبور جدید باید حداقل ۴ رقم یا کاراکتر باشد.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("رمز عبورهای جدید با یکدیگر تطابق ندارند.");
      return;
    }

    localStorage.setItem("app_security_passcode", newPassword.trim());
    setSuccessMsg("رمز عبور جدید ثبت شد. سیستم هم‌اکنون باز می‌شود.");
    
    setTimeout(() => {
      onUnlock();
    }, 1200);
  };

  // Skip Login / Bypass for local development (only if requested explicitly, we force lock as user requested "بزار")

  return (
    <div className="fixed inset-0 bg-slate-950 font-sans z-50 flex flex-col items-center justify-center p-4" id="login-lock-screen">
      
      {/* Dynamic Background Light Orbs */}
      <div className="absolute top-1/4 left-1/4 h-80 w-80 bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 bg-teal-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-md glass-card border border-white/10 rounded-2xl p-6 md:p-8 space-y-6 text-right relative overflow-hidden shadow-2xl">
        
        {/* Brand/Icons Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-2xl text-emerald-400 inline-block animate-pulse">
            <Coins className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-extrabold text-slate-100 tracking-tight">سیستم مدیریت اقساط خانوادگی</h1>
            <p className="text-[11px] text-slate-400 mt-1 font-medium">سند هوشمند و حسابدار پرداخت اقساط و وام‌ها</p>
          </div>
        </div>

        {/* ERROR / SUCCESS FEEDBACK */}
        {errorMsg && (
          <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-fade-in justify-start">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-bold">{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs px-4 py-3 rounded-xl flex items-center gap-2 animate-fade-in justify-start">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span className="font-bold">{successMsg}</span>
          </div>
        )}

        {/* 1. FLOW: LOGIN (ENTER SECURITY PASSWORD) */}
        {currentFlow === "login" && (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5 justify-start">
                <KeyRound className="h-4 w-4 text-emerald-400" />
                رمز عبور امنیتی برای ورود را وارد کنید
              </label>
              
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="رمز عبور شما..."
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  autoFocus
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl pl-12 pr-4 py-3 text-sm text-slate-100 outline-none transition-all placeholder:text-slate-500 font-sans tracking-widest text-left font-bold"
                />
                
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-3.5 top-3.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 active:scale-[0.98] text-white font-bold py-3 text-sm rounded-xl hover:shadow-lg hover:shadow-emerald-500/10 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2"
            >
              <Unlock className="h-4 w-4" />
              تایید رمز و گشایش صندوق مدیریت اقساط
            </button>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setSuccessMsg("");
                  setCurrentFlow("recover");
                }}
                className="text-xs font-bold text-slate-400 hover:text-white transition-colors cursor-pointer inline-block"
              >
                آیا رمز وورد خود را فراموش کرده‌اید؟ (بازیابی رمز)
              </button>
            </div>
          </form>
        )}

        {/* 2. FLOW: INITIAL SYSTEM SETUP */}
        {currentFlow === "setup" && (
          <form onSubmit={handleSetupSubmit} className="space-y-4 animate-fade-in">
            <div className="bg-emerald-500/10 border border-emerald-500/15 p-3 rounded-xl">
              <p className="text-[10px] text-slate-300 leading-relaxed font-bold">
                🔒 جهت حفظ حریم خصوصی اطلاعات مالی شما، لطفاً یک رمز عبور به همراه سوال امنیتی ثبت نمایید. در دفعات بعدی گشایش برنامه، این رمز از شما مطالبه می‌گردد.
              </p>
            </div>

            {/* Set passcode */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-350 block">رمز عبور جدید <span className="text-rose-500">*</span></label>
                <input
                  type="password"
                  placeholder="حداقل ۴ کاراکتر"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-sans text-left font-bold"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-slate-350 block">تایید مجدد رمز عبور <span className="text-rose-500">*</span></label>
                <input
                  type="password"
                  placeholder="مجدداً تایپ کنید"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-sans text-left font-bold"
                />
              </div>
            </div>

            {/* Recovery Option (بازیابی رمز) */}
            <div className="space-y-3 border-t border-white/5 pt-3">
              <div className="flex items-center gap-1.5 justify-start text-xs font-bold text-emerald-400">
                <ShieldQuestion className="h-4 w-4" />
                تنظیمات امنیت بازیابی کلمه عبور
              </div>

              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 font-bold block">انتخاب سوال امنیتی برای بازیابی</label>
                <select
                  value={selectedQuestion}
                  onChange={(e) => setSelectedQuestion(e.target.value)}
                  className="w-full bg-slate-900 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl p-2.5 text-xs text-slate-100 outline-none transition-all font-bold"
                >
                  {SECURITY_QUESTIONS.map(q => (
                    <option key={q} value={q} className="bg-slate-950 text-slate-300">{q}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] text-slate-400 font-bold block">پاسخ دقیق سوال انتخابی شما <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  placeholder="پاسخ را اینجا یادداشت کنید (حساس به کوچک/بزرگی حروف نیست)"
                  value={securityAnswer}
                  onChange={(e) => setSecurityAnswer(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-bold"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold py-3 text-xs rounded-xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              ثبت نهایی و ورود به برنامه
            </button>
          </form>
        )}

        {/* 3. FLOW: RECOVERY (بازیابی رمز عبور) */}
        {currentFlow === "recover" && (
          <form onSubmit={handleRecoverSubmit} className="space-y-4 animate-fade-in">
            <div className="space-y-2 text-right">
              <h3 className="text-sm font-bold text-slate-205">فرآیند بازیابی کلمه عبور</h3>
              <p className="text-[10px] text-slate-400 leading-relaxed font-bold">
                جهت ریست کردن کلمه عبور خود، پاسخ انتخابی برای سوال امنیتی زیر را که در اولین راه‌اندازی تعیین کرده‌اید، دقیقاً وارد نمایید:
              </p>
            </div>

            <div className="p-3 bg-white/5 border border-white/5 rounded-xl block text-xs">
              <span className="text-[9px] text-slate-500 block">سوال امنیتی شما:</span>
              <strong className="text-slate-205 font-bold block mt-1 leading-relaxed">{recoveryQuestion}</strong>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] text-slate-400 block font-bold">پاسخ امنیتی شما چیست؟</label>
              <input
                type="text"
                placeholder="پاسخ خود را بنویسید..."
                value={recoveryAnswerInput}
                onChange={(e) => {
                  setRecoveryAnswerInput(e.target.value);
                  if (errorMsg) setErrorMsg("");
                }}
                className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-bold"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setErrorMsg("");
                  setSuccessMsg("");
                  setCurrentFlow("login");
                }}
                className="flex-1 bg-white/5 text-slate-350 hover:bg-white/10 py-2.5 text-xs rounded-xl font-bold transition-all cursor-pointer text-center"
              >
                بازگشت
              </button>
              
              <button
                type="submit"
                className="flex-1 bg-gradient-to-r from-emerald-500 to-teal-500 hover:opacity-90 py-2.5 text-xs rounded-xl text-white font-bold transition-all cursor-pointer"
              >
                بررسی صحت پاسخ
              </button>
            </div>
          </form>
        )}

        {/* 4. FLOW: RESET PASSWORD */}
        {currentFlow === "reset" && (
          <form onSubmit={handleResetSubmit} className="space-y-4 animate-fade-in">
            <div className="space-y-1 block">
              <h3 className="text-sm font-bold text-slate-250">تعیین رمز عبور وورد جدید</h3>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                رمز عبور جدیدی را تعیین کنید که دوباره بتوانید با امنیت وارد سیستم شوید.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-350 block">رمز عبور جدید</label>
              <input
                type="password"
                placeholder="حداقل ۴ رقم یا کاراکتر"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-sans text-left font-bold"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-350 block">تایید رمز عبور جدید</label>
              <input
                type="password"
                placeholder="مجدداً وارد کنید"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 focus:border-emerald-500 hover:border-white/20 rounded-xl px-4 py-2.5 text-xs text-slate-100 outline-none transition-all placeholder:text-slate-500 font-sans text-left font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 text-xs rounded-xl cursor-pointer shadow-lg transition-all"
            >
              ذخیره تغییرات و بازگشایی داشبورد
            </button>
          </form>
        )}

        {/* Footer info lock */}
        <div className="pt-2 text-center text-[10px] text-slate-500 tracking-wide font-sans select-none border-t border-white/5 flex items-center justify-center gap-1.5 direction-rtl">
          <span>حفاظت اطلاعات متمرکز در سیستم محلی فایروال کاربری</span>
          <Lock className="h-3.5 w-3.5 inline text-slate-600" />
        </div>

      </div>
    </div>
  );
}
