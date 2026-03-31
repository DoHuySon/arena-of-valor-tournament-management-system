import React, { useState } from "react";
import { Link } from "react-router-dom";
import Alert from "../../components/ui/alert/Alert";
import Button from "../auth/components/Button";
import authService from "./services/authService";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const validateEmail = (value: string) => {
    if (!value.trim()) return "Email không được để trống";
    // Improved email regex - requires proper TLD
    const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
    if (!emailRegex.test(value)) return "Email không hợp lệ";
    
    // Additional check: must have valid TLD (at least 2 characters after last dot)
    const parts = value.split('@');
    if (parts.length === 2) {
      const domain = parts[1];
      const domainParts = domain.split('.');
      if (domainParts.length < 2 || domainParts[domainParts.length - 1].length < 2) {
        return "Email không hợp lệ (domain không đúng định dạng)";
      }
    }
    
    return "";
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setEmail(value);
    
    // Clear errors when typing
    if (error) setError("");
    if (success) setSuccess("");
    
    // Real-time validation
    if (value.trim()) {
      const validation = validateEmail(value);
      setEmailError(validation);
    } else {
      setEmailError("");
    }
  };

  const handleSubmit = async () => {
    const validation = validateEmail(email);
    if (validation) {
      setEmailError(validation);
      setError(validation);
      return;
    }
    
    try {
      setLoading(true);
      setError("");
      setSuccess("");
      setEmailError("");
      
      const response = await authService.forgotPassword(email.trim());
      console.log("Forgot password response:", response);
      
      setSuccess(response.data.message || "Liên kết đặt lại mật khẩu đã được gửi vào email của bạn.");
    } catch (err: any) {
      console.error("Forgot password error:", err);
      console.error("Error response:", err?.response);
      
      const errorMessage = 
        err?.response?.data?.message || 
        err?.data?.message || 
        err?.message ||
        "Có lỗi xảy ra, vui lòng thử lại.";
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg-main flex items-center justify-center p-4 relative">
      {/* Background Pattern */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%239C92AC\' fill-opacity=\'0.05\'%3E%3Cpath d=\'m36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
        }}
      ></div>

      <div className="w-full max-w-4xl flex bg-brand-surface/90 backdrop-blur-xl rounded-theme shadow-theme-xl border-theme border-brand-border-subtle overflow-hidden">
        {/* Left Side - Form */}
        <div className="w-full lg:w-1/2 p-8 lg:p-12 flex flex-col justify-center">
        {/* Back Button */}
  <Link
    to="/login"
    className="absolute top-6 left-6 w-10 h-10 flex items-center justify-center 
               rounded-full bg-brand-surface-soft border border-brand-border-subtle 
               hover:bg-brand-accent/10 transition-colors"
  >
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className="h-5 w-5 text-brand-text-main"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  </Link>
          <div className="max-w-md mx-auto w-full text-center">
            <div
              onClick={() => window.location.href = '/homepage'}
              className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg cursor-pointer hover:scale-110 transition-transform duration-200"
            >
              <img
                src="/Arenium.png"
                alt="Arenium Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-3xl font-bold text-brand-text-main mb-2">Quên mật khẩu</h1>
            <p className="text-brand-text-muted mb-6">
              Vui lòng nhập email được liên kết với tài khoản để nhận liên kết đặt lại mật khẩu.
            </p>
          </div>

          {error && <Alert title="Lỗi" message={error} variant="error" />}
          {success && <Alert title="Thành công" message={success} variant="success" />}

          <div className="mb-4">
            <label className="block text-brand-text-muted text-sm font-medium mb-2">
              Email của bạn
            </label>
            <input
              type="email"
              className={`input-theme w-full p-4 ${
                emailError ? 'border-red-500 focus:ring-red-500' : ''
              }`}
              placeholder="example@domain.com"
              value={email}
              onChange={handleEmailChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !emailError && email.trim()) {
                  handleSubmit();
                }
              }}
            />
            {emailError && (
              <p className="text-red-400 text-xs mt-2 flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {emailError}
              </p>
            )}
            <p className="text-brand-text-muted text-xs mt-2">
              Ví dụ: user@gmail.com, admin@company.vn
            </p>
          </div>

          <Button
            title="Gửi liên kết"
            handleClick={handleSubmit}
            loading={loading}
            disabled={!email.trim() || !!emailError || loading}
            className="btn-primary-theme w-full py-4 font-semibold transition-all duration-200 shadow-theme-md hover:shadow-theme-lg disabled:opacity-50 disabled:cursor-not-allowed"
          />
        </div>

        {/* Right Side - Image */}
        <div className="hidden lg:flex lg:w-1/2 relative">
          <div className="absolute inset-0 bg-brand-accent/20 z-10"></div>
          <img
            src="https://res.cloudinary.com/drdm7ckas/image/upload/v1763741489/481114748_1045347137627093_4680252009671337082_n_txikvq.jpg"
            alt="Giải đấu Liên Quân Mobile"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
