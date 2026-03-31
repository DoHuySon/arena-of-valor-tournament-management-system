import { useState } from "react";
import Button from "../../../components/ui/button/Button";
import { Spinner } from "../../../components/ui/loading/Spinner";
import { Toast } from "../../../components/ui/toast/Toast";
import { useAuth } from "../../../context/AuthContext";
import userService from "../services/userService";

export default function UserAddressTab() {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);


  const [formData, setFormData] = useState({
    username: user?.name || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const [errors, setErrors] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: ""
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));

    // Validation
    if (name === "newPassword") {
      if (value && value.length < 8) {
        setErrors(prev => ({ ...prev, newPassword: "Mật khẩu phải có ít nhất 8 ký tự" }));
      } else {
        setErrors(prev => ({ ...prev, newPassword: "" }));
      }
    }

    if (name === "confirmPassword") {
      if (value !== formData.newPassword) {
        setErrors(prev => ({ ...prev, confirmPassword: "Mật khẩu không khớp" }));
      } else {
        setErrors(prev => ({ ...prev, confirmPassword: "" }));
      }
    }
  };

  const handleSubmit = async () => {
    if (!formData.currentPassword) {
      setToastMessage("Vui lòng nhập mật khẩu hiện tại");
      setToastType("error");
      setShowToast(true);
      return;
    }

    if (!formData.newPassword) {
      setToastMessage("Vui lòng nhập mật khẩu mới");
      setToastType("error");
      setShowToast(true);
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setToastMessage("Mật khẩu không khớp");
      setToastType("error");
      setShowToast(true);
      return;
    }

    if (errors.newPassword || errors.confirmPassword) {
      setToastMessage("Vui lòng kiểm tra lại thông tin");
      setToastType("error");
      setShowToast(true);
      return;
    }

    setIsLoading(true);
    try {
      const response = await userService.changePassword(
        parseInt(user?.id || ""),
        formData.currentPassword,
        formData.newPassword
      );

      if (response.code === 200) {
        setToastMessage(response.message);
        setToastType("success");
        setFormData(prev => ({ ...prev, currentPassword: "", newPassword: "", confirmPassword: "" }));
      } else {
        setToastMessage(response.message || "Cập nhật thất bại!");
        setToastType("error");
      }
    } catch (error: any) {
      const message = error.response?.data?.message || "Lỗi hệ thống khi đổi mật khẩu!";
      setToastMessage(message);
      setToastType("error");
    } finally {

      setShowToast(true);
      setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md transition-shadow duration-300">
      <h2 className="text-xl font-bold text-brand-text-main mb-6">Đăng nhập và bảo mật</h2>

      <div className="space-y-6">
        {/* Username field */}
        <div>
          <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-brand-text-muted">Tên đăng nhập</label>
          <input
            type="text"
            name="username"
            value={formData.username}
            disabled
            className="w-full input-theme cursor-not-allowed"
          />
        </div>

        {/* Bind type */}
        <div>
          <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-brand-text-muted">Liên kết</label>
          <div className="flex items-center gap-2 px-4 py-3 rounded-theme border border-theme bg-brand-surface-soft">
            <img src="/images/google.png" alt="Google" className="w-5 h-5" />
            <span className="text-brand-text-main">Google</span>
          </div>
        </div>

        {/* Current password field */}
        <div>
          <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-brand-text-muted">Mật khẩu hiện tại</label>
          <div className="relative">
            <input
              type={showCurrentPassword ? "text" : "password"}
              name="currentPassword"
              value={formData.currentPassword}
              onChange={handleInputChange}
              className="w-full input-theme pr-10"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main"
            >
              {showCurrentPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                  <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
          {errors.currentPassword && <p className="mt-1 text-xs text-error-500">{errors.currentPassword}</p>}
        </div>

        {/* New password field */}
        <div>
          <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-brand-text-muted">Mật khẩu mới</label>
          <div className="relative">
            <input
              type={showNewPassword ? "text" : "password"}
              name="newPassword"
              value={formData.newPassword}
              onChange={handleInputChange}
              className="w-full input-theme pr-10"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main"
            >
              {showNewPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                  <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
          {errors.newPassword && <p className="mt-1 text-xs text-error-500">{errors.newPassword}</p>}
        </div>

        {/* Confirm password field */}
        <div>
          <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-brand-text-muted">Nhập lại mật khẩu mới</label>
          <div className="relative">
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className="w-full input-theme pr-10"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-text-muted hover:text-brand-text-main"
            >
              {showConfirmPassword ? (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M3.707 2.293a1 1 0 00-1.414 1.414l14 14a1 1 0 001.414-1.414l-1.473-1.473A10.014 10.014 0 0019.542 10C18.268 5.943 14.478 3 10 3a9.958 9.958 0 00-4.512 1.074l-1.78-1.781zm4.261 4.26l1.514 1.515a2.003 2.003 0 012.45 2.45l1.514 1.514a4 4 0 00-5.478-5.478z" clipRule="evenodd" />
                  <path d="M12.454 16.697L9.75 13.992a4 4 0 01-3.742-3.741L2.335 6.578A9.98 9.98 0 00.458 10c1.274 4.057 5.065 7 9.542 7 .847 0 1.669-.105 2.454-.303z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                  <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          </div>
          {errors.confirmPassword && <p className="mt-1 text-xs text-error-500">{errors.confirmPassword}</p>}
        </div>

        {/* Update button */}
        <div className="flex justify-end pt-6 border-t border-theme">
          <Button size="sm" onClick={handleSubmit} disabled={isLoading}>
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Đang cập nhật...
              </>
            ) : (
              "Cập nhật"
            )}
          </Button>
        </div>
      </div>

      {/* Toast Notification */}
      {showToast && (
        <Toast
          message={toastMessage}
          type={toastType}
          onClose={() => setShowToast(false)}
        />
      )}
    </div>
  );
}
