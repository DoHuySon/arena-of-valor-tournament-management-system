import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext";
import Button from "../../../components/ui/button/Button";
import { Spinner } from "../../../components/ui/loading/Spinner";
import { Toast } from "../../../components/ui/toast/Toast";
import userService from "../services/userService";

interface UserInfo {
  displayName: string;
  email: string;
  phone: string;
  gender: "" | "male" | "female" | "other";
  birthDate: string;
  identityCard: {
    number: string;
    issueDate: string;
    issuePlace: string;
    frontImage: string;
    backImage: string;
  };
  studentCard: {
    image: string;
  };
  bankName: string;
  bankAccountNumber: string;
  bankAccountOwnerName: string;
}

export default function UserInfoTab() {
  const { user, setUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");

  const emptyIdentityCard = { number: "", issueDate: "", issuePlace: "", frontImage: "", backImage: "" };
  const emptyStudentCard = { image: "" };

  const [userInfo, setUserInfo] = useState<UserInfo>({
    displayName: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    gender: user?.gender || "",
    birthDate: user?.birthDate || "",
    identityCard: user?.identityCard || emptyIdentityCard,
    studentCard: user?.studentCard || emptyStudentCard,
    bankName: user?.bankName || "",
    bankAccountNumber: user?.bankAccountNumber || "",
    bankAccountOwnerName: user?.bankAccountOwnerName || ""
  });

  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [identityCardError, setIdentityCardError] = useState("");
  const [bankNameError, setBankNameError] = useState("");
  const [bankAccountNumberError, setBankAccountNumberError] = useState("");
  const [bankAccountOwnerNameError, setBankAccountOwnerNameError] = useState("");

  const showToastMsg = (message: string, type: "success" | "error" = "success") => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
  };

  // Đồng bộ userInfo khi user trong context thay đổi
  useEffect(() => {
    if (user) {
      setUserInfo({
        displayName: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        gender: user.gender || "",
        birthDate: user.birthDate || "",
        identityCard: user.identityCard || emptyIdentityCard,
        studentCard: user.studentCard || emptyStudentCard,
        bankName: user.bankName || "",
        bankAccountNumber: user.bankAccountNumber || "",
        bankAccountOwnerName: user.bankAccountOwnerName || ""
      });
    }
  }, [user]);

  const validateDisplayName = (name: string) => {
    if (!name.trim()) return "Vui lòng nhập tên hiển thị!";
    if (/^\s+$/.test(name)) return "Tên không được chỉ toàn khoảng trắng!";
    if (!/^(?! )[A-Za-zÀ-ỹ0-9]+(?: [A-Za-zÀ-ỹ0-9]+)*(?<! )$/.test(name))
      return "Tên không hợp lệ! (không để space đầu/cuối, không có 2 space liền nhau)";
    return "";
  };

  const validateVietnamesePhoneNumber = (phone: string): string => {
    if (!phone || !phone.trim()) return "";
    
    const trimmedPhone = phone.trim();
    // Regex cho số điện thoại Việt Nam:
    // - Bắt đầu bằng 0 theo sau bởi (3|5|7|8|9) và 8 chữ số nữa (tổng 10 số)
    const vietnamesePhoneRegex = /^0(2|3|5|7|8|9)[0-9]{8}$/;
    
    if (!vietnamesePhoneRegex.test(trimmedPhone)) {
      return "Số điện thoại không hợp lệ! Vui lòng nhập số điện thoại Việt Nam hợp lệ (VD: 0912345678)";
    }
    
    return "";
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name.startsWith("identityCard.")) {
      const key = name.split(".")[1];
      setUserInfo(prev => ({ ...prev, identityCard: { ...prev.identityCard, [key]: value } }));
      
      // Validate identity card number uniqueness
      if (key === "number" && value.trim() && !user?.identityCard?.number) {
        validateIdentityCardUnique(value.trim());
      } else if (key === "number" && !value.trim()) {
        setIdentityCardError("");
      }
    } else if (name.startsWith("studentCard.")) {
      const key = name.split(".")[1];
      setUserInfo(prev => ({ ...prev, studentCard: { ...prev.studentCard, [key]: value } }));
    } else {
      setUserInfo(prev => ({ ...prev, [name]: value }));
      
      // Validate phone format and uniqueness
      if (name === "phone") {
        if (!value.trim()) {
          // Nếu không nhập gì thì clear error
          setPhoneError("");
        } else {
          const formatError = validateVietnamesePhoneNumber(value);
          if (formatError) {
            setPhoneError(formatError);
          } else {
            // Nếu format đúng, clear error format ngay và check uniqueness
            setPhoneError("");
            validatePhoneUnique(value.trim());
          }
        }
      }
    }

    if (name === "displayName") setNameError(validateDisplayName(value));
    
    // Bank info validation
    if (name === "bankName") {
      if (value.length > 100) {
        setBankNameError("Tên ngân hàng không được vượt quá 100 ký tự");
      } else {
        setBankNameError("");
      }
    }
    
    if (name === "bankAccountNumber") {
      if (value && !/^[0-9]*$/.test(value)) {
        setBankAccountNumberError("Số tài khoản chỉ được chứa chữ số");
      } else if (value && (value.length < 6 || value.length > 20)) {
        setBankAccountNumberError("Số tài khoản phải từ 6-20 chữ số");
      } else {
        setBankAccountNumberError("");
      }
    }
    
    if (name === "bankAccountOwnerName") {
      // Auto-convert to uppercase
      const upperValue = value.toUpperCase();
      setUserInfo(prev => ({ ...prev, bankAccountOwnerName: upperValue }));
      if (upperValue && !/^[A-Z ]*$/.test(upperValue)) {
        setBankAccountOwnerNameError("Tên chủ tài khoản chỉ được chứa chữ cái viết hoa không dấu và khoảng trắng");
      } else if (upperValue.length > 100) {
        setBankAccountOwnerNameError("Tên chủ tài khoản không được vượt quá 100 ký tự");
      } else {
        setBankAccountOwnerNameError("");
      }
      return; // Already set the value above
    }
  };

  const validatePhoneUnique = async (phone: string) => {
    try {
      const response = await userService.checkUnique({ 
        phoneNumber: phone,
        excludeUserId: user?.id ? parseInt(user.id) : undefined
      });
      if (response.data?.data?.phoneNumberExists) {
        setPhoneError("Số điện thoại này đã được sử dụng");
      } else {
        setPhoneError("");
      }
    } catch (error) {
      console.error("Error checking phone uniqueness:", error);
    }
  };

  const validateIdentityCardUnique = async (identityCard: string) => {
    try {
      const response = await userService.checkUnique({ 
        identityCard,
        excludeUserId: user?.id ? parseInt(user.id) : undefined
      });
      if (response.data?.data?.identityCardExists) {
        setIdentityCardError("Số CCCD/CMND này đã được sử dụng");
      } else {
        setIdentityCardError("");
      }
    } catch (error) {
      console.error("Error checking identity card uniqueness:", error);
    }
  };

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string>(user?.avatar_url || "/images/user/owner.jpg");

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      showToastMsg("Ảnh vượt quá 5MB!", "error");
      return;
    }

    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      showToastMsg("Ảnh vượt quá 10MB!", "error");
      return;
    }

    try {
      const reader = new FileReader();
      const result = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const [type, key] = field.split(".");
      if (type === "identityCard") {
        setUserInfo(prev => ({ ...prev, identityCard: { ...prev.identityCard, [key]: result } }));
      } else if (type === "studentCard") {
        setUserInfo(prev => ({ ...prev, studentCard: { ...prev.studentCard, [key]: result } }));
      }
    } catch (error) {
      console.error("Error reading file:", error);
      showToastMsg("Không thể đọc file ảnh!", "error");
    }
  };

    const handleSave = async () => {
        // Validate displayName nếu có nhập
        if (userInfo.displayName && nameError) {
            showToastMsg(nameError, "error");
            return;
        }

        // Validate phone format
        if (userInfo.phone?.trim()) {
            const phoneFormatError = validateVietnamesePhoneNumber(userInfo.phone);
            if (phoneFormatError) {
                showToastMsg(phoneFormatError, "error");
                return;
            }
        }

        // Validate phone uniqueness
        if (phoneError) {
            showToastMsg(phoneError, "error");
            return;
        }

        // Validate birth date - không được là ngày tương lai
        if (userInfo.birthDate) {
            const birthDate = new Date(userInfo.birthDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (birthDate > today) {
                showToastMsg("Ngày sinh không được là ngày trong tương lai!", "error");
                return;
            }
        }

        // Validate identity card uniqueness
        if (identityCardError) {
            showToastMsg(identityCardError, "error");
            return;
        }

        // Validate bank info
        if (bankNameError) {
            showToastMsg(bankNameError, "error");
            return;
        }
        if (bankAccountNumberError) {
            showToastMsg(bankAccountNumberError, "error");
            return;
        }
        if (bankAccountOwnerNameError) {
            showToastMsg(bankAccountOwnerNameError, "error");
            return;
        }

        setIsLoading(true);

        try {
            // Nếu có avatarFile, upload avatar trước
            let newAvatarUrl = user?.avatar_url;
            if (avatarFile) {
                const avatarResponse = await userService.updateProfile(
                    parseInt(user?.id || ""),
                    userInfo.displayName,
                    avatarFile
                );
                
                if (avatarResponse.data?.data?.avatarUrl) {
                    newAvatarUrl = avatarResponse.data.data.avatarUrl;
                } else if (avatarResponse.data?.avatarUrl) {
                    newAvatarUrl = avatarResponse.data.avatarUrl;
                }
            }

            // Chỉ gửi các trường có giá trị (không bắt buộc)
            const updateData: any = {};
        
        // Tên hiển thị
        if (userInfo.displayName?.trim()) {
            updateData.name = userInfo.displayName.trim();
        }
        
        // Số điện thoại
        if (userInfo.phone?.trim()) {
            updateData.phoneNumber = userInfo.phone.trim();
        }
        
        // Giới tính
        if (userInfo.gender) {
            updateData.gender = userInfo.gender.toUpperCase();
        }
        
        // Ngày sinh
        if (userInfo.birthDate) {
            updateData.dateOfBirth = userInfo.birthDate;
        }
        
        // Thông tin CCCD/CMND
        if (userInfo.identityCard.number?.trim()) {
            updateData.identityCard = userInfo.identityCard.number.trim();
        }
        
        if (userInfo.identityCard.issueDate) {
            updateData.identityCardIssueDate = userInfo.identityCard.issueDate;
        }
        
        if (userInfo.identityCard.issuePlace?.trim()) {
            updateData.identityCardIssuePlace = userInfo.identityCard.issuePlace.trim();
        }
        
        // Ảnh CCCD/CMND - chỉ gửi ảnh mới (base64)
        if (userInfo.identityCard.frontImage?.startsWith('data:image')) {
            updateData.identityCardFrontImage = userInfo.identityCard.frontImage;
        }
        
        if (userInfo.identityCard.backImage?.startsWith('data:image')) {
            updateData.identityCardBackImage = userInfo.identityCard.backImage;
        }
        
        // Ảnh thẻ sinh viên - chỉ gửi ảnh mới (base64)
        if (userInfo.studentCard.image?.startsWith('data:image')) {
            updateData.studentCardImage = userInfo.studentCard.image;
        }

        // Thông tin ngân hàng
        if (userInfo.bankName?.trim()) {
            updateData.bankName = userInfo.bankName.trim();
        }
        if (userInfo.bankAccountNumber?.trim()) {
            updateData.bankAccountNumber = userInfo.bankAccountNumber.trim();
        }
        if (userInfo.bankAccountOwnerName?.trim()) {
            updateData.bankAccountOwnerName = userInfo.bankAccountOwnerName.trim();
        }
        
        const response = await userService.updateUserInfo(parseInt(user?.id || ""), updateData);

        if (response.data && user) {
            // Update context user với avatar mới
            setUser({
                ...user,
                name: userInfo.displayName,
                phone: userInfo.phone,
                gender: (userInfo.gender?.toLowerCase() as "male" | "female" | "other") || "",
                birthDate: userInfo.birthDate,
                identityCard: { ...userInfo.identityCard },
                studentCard: { ...userInfo.studentCard },
                avatar_url: newAvatarUrl || user.avatar_url,
                bankName: userInfo.bankName,
                bankAccountNumber: userInfo.bankAccountNumber,
                bankAccountOwnerName: userInfo.bankAccountOwnerName
            });
        }

        showToastMsg("Cập nhật thành công!", "success");
        
        // Reset avatar file sau khi upload thành công
        setAvatarFile(null);
    } catch (error) {
        console.error("Lỗi khi cập nhật:", error);
        showToastMsg("Cập nhật thất bại!", "error");
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="p-6 bg-brand-surface border border-theme rounded-theme shadow-theme-md transition-shadow duration-300">
      <h2 className="text-xl font-bold text-brand-text-main mb-6">Thông tin cá nhân</h2>

      <div className="space-y-4">
        {/* Avatar Upload */}
        <div className="flex flex-col items-center gap-2 pb-4 border-b border-theme">
          <div className="relative w-24 h-24 overflow-hidden border border-theme rounded-full flex items-center justify-center bg-brand-surface-soft backdrop-blur-xl group cursor-pointer">
            <img
              src={avatarPreview}
              alt="avatar"
              className="w-full h-full object-cover"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.onerror = null;
                target.src = "/images/user/owner.jpg";
              }}
            />
            {/* Upload Icon Overlay */}
            <label htmlFor="avatar-upload-info" className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer rounded-full">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </label>
          </div>
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
            id="avatar-upload-info"
          />
          <p className="text-xs text-brand-text-muted text-center">
            Ảnh tối thiểu 200×200px, dung lượng ≤ 5MB
          </p>
        </div>

        {/* Thông tin cơ bản */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div>
            <label className="block mb-2 text-xs text-brand-text-muted">Tên hiển thị</label>
            <input
              type="text"
              name="displayName"
              value={userInfo.displayName}
              onChange={handleInputChange}
              placeholder="Nhập tên hiển thị (không bắt buộc)"
              className="w-full input-theme text-lg"
            />
            {nameError && <p className="mt-1 text-xs text-error-500">{nameError}</p>}
          </div>

          <div>
            <label className="block mb-2 text-xs text-brand-text-muted">Email</label>
            <input
              type="email"
              name="email"
              value={userInfo.email}
              disabled
              className="w-full input-theme text-lg cursor-not-allowed opacity-60"
            />
          </div>

          <div>
            <label className="block mb-2 text-xs text-brand-text-muted">Số điện thoại</label>
            <input
              type="tel"
              name="phone"
              value={userInfo.phone}
              onChange={handleInputChange}
              className={`w-full input-theme text-lg ${
                phoneError ? 'border-error-500 focus:ring-error-500' : ''
              }`}
            />
            {phoneError && <p className="mt-1 text-xs text-error-500">{phoneError}</p>}
          </div>

<div>
  <label className="block mb-2 text-xs leading-normal text-brand-text-muted">Giới tính</label>
  <select
    name="gender"
    value={userInfo.gender}
    onChange={(e) =>
      setUserInfo(prev => ({
        ...prev,
        gender: e.target.value as "male" | "female" | "other"
      }))
    }
    className="w-full input-theme text-lg font-medium"
  >
    <option value="male">Nam</option>
    <option value="female">Nữ</option>
    <option value="other">Khác</option>
  </select>
</div>

          <div>
            <label className="block mb-2 text-xs text-brand-text-muted">Ngày sinh</label>
            <input
              type="date"
              name="birthDate"
              value={userInfo.birthDate}
              onChange={handleInputChange}
              max={new Date().toISOString().split('T')[0]}
              className="w-full input-theme text-lg"
            />
          </div>
        </div>

        {/* Thông tin ngân hàng */}
        <div className="border-t border-theme pt-4">
          <h3 className="text-md font-semibold text-brand-text-main mb-3">
            Thông tin ngân hàng (dùng cho hoàn tiền)
          </h3>
          <p className="text-xs text-brand-text-muted mb-4">
            Thông tin này sẽ được sử dụng để hoàn tiền khi giải đấu bị hủy. Vui lòng điền chính xác.
          </p>
          
          {/* Warning if bank info is incomplete */}
          {(!userInfo.bankName || !userInfo.bankAccountNumber || !userInfo.bankAccountOwnerName) && (
            <div className="mb-4">
              <div className="bg-warning-500/20 border border-warning-500/50 rounded-theme px-3 py-2 flex items-start gap-2">
                <div className="text-xs text-warning-300">
                  <p className="font-semibold">Chưa có đầy đủ thông tin ngân hàng</p>
                  <p className="mt-1">Bạn nên bổ sung thông tin này để thuận tiện cho việc hoàn tiền nếu giải đấu bị hủy.</p>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">Tên ngân hàng</label>
              <input
                type="text"
                name="bankName"
                value={userInfo.bankName}
                onChange={handleInputChange}
                placeholder="VD: Vietcombank, TPBank, MB Bank"
                className={`w-full input-theme text-lg ${bankNameError ? 'border-error-500 focus:ring-error-500' : ''}`}
              />
              {bankNameError && <p className="mt-1 text-xs text-error-500">{bankNameError}</p>}
            </div>

            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">Số tài khoản</label>
              <input
                type="text"
                name="bankAccountNumber"
                value={userInfo.bankAccountNumber}
                onChange={handleInputChange}
                placeholder="Nhập số tài khoản"
                className={`w-full input-theme text-lg ${bankAccountNumberError ? 'border-error-500 focus:ring-error-500' : ''}`}
              />
              {bankAccountNumberError && <p className="mt-1 text-xs text-error-500">{bankAccountNumberError}</p>}
            </div>

            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">Tên chủ tài khoản</label>
              <input
                type="text"
                name="bankAccountOwnerName"
                value={userInfo.bankAccountOwnerName}
                onChange={handleInputChange}
                placeholder="VD: NGUYEN VAN A (viết hoa, không dấu)"
                className={`w-full input-theme text-lg ${bankAccountOwnerNameError ? 'border-error-500 focus:ring-error-500' : ''}`}
              />
              {bankAccountOwnerNameError && <p className="mt-1 text-xs text-error-500">{bankAccountOwnerNameError}</p>}
            </div>
          </div>
        </div>

        {/* CCCD/CMND */}
        <div className="border-t border-theme pt-4">
          <h3 className="text-md font-semibold text-brand-text-main mb-3">
            Thông tin CCCD/CMND
            {(user?.identityCard?.number && user?.identityCard?.frontImage && user?.identityCard?.backImage && user?.studentCard?.image) && (
              <span className="ml-3 text-xs text-warning-400 font-normal">(Nếu muốn thay đổi thông tin, hãy liên hệ với ban tổ chức (aov.tournament.system@gmail.com))</span>
            )}
          </h3>
          
          {(!user?.identityCard?.number || !user?.identityCard?.frontImage || !user?.identityCard?.backImage || !user?.studentCard?.image) && (
            <div className="mb-4">
              <div className="bg-warning-500/20 border border-warning-500/50 rounded-theme px-3 py-2 flex items-start gap-2 max-w-2xl">

                <div className="text-xs text-warning-300">
                  <p className="font-semibold">⚠️ Chú ý quan trọng:</p>
                  <p className="mt-1">Thông tin CCCD/CMND và ảnh liên quan chỉ được cập nhật <span className="font-bold text-warning-200">MỘT LẦN duy nhất</span>.</p>
                  <p className="mt-1">Vui lòng kiểm tra kỹ thông tin trước khi lưu. Nếu cần thay đổi sau này, bạn phải liên hệ ban tổ chức (aov.tournament.system@gmail.com).</p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">
                Số CCCD/CMND
              </label>
              <input
                type="text"
                name="identityCard.number"
                value={userInfo.identityCard.number}
                onChange={handleInputChange}
                disabled={!!user?.identityCard?.number}
                className={`w-full input-theme text-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                  identityCardError ? 'border-error-500 focus:ring-error-500' : ''
                }`}
                placeholder={user?.identityCard?.number ? "" : "Nhập số CCCD/CMND"}
              />
              {identityCardError && <p className="mt-1 text-xs text-error-500">{identityCardError}</p>}
            </div>

            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">
                Ngày cấp
              </label>
              <input
                type="date"
                name="identityCard.issueDate"
                value={userInfo.identityCard.issueDate}
                onChange={handleInputChange}
                disabled={!!user?.identityCard?.issueDate}
                className="w-full input-theme text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">
                Nơi cấp
              </label>
              <input
                type="text"
                name="identityCard.issuePlace"
                value={userInfo.identityCard.issuePlace}
                onChange={handleInputChange}
                disabled={!!user?.identityCard?.issuePlace}
                className="w-full input-theme text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                placeholder={user?.identityCard?.issuePlace ? "" : "Nhập nơi cấp"}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 mt-3 lg:grid-cols-3">
            {/* CCCD Front */}
            {["frontImage", "backImage"].map((side) => {
              const isLocked = !!(user?.identityCard?.[side as "frontImage" | "backImage"] && !user.identityCard[side as "frontImage" | "backImage"].startsWith('data:image'));
              return (
              <div key={side}>
                <label className="block mb-2 text-xs text-brand-text-muted">
                  Ảnh mặt {side === "frontImage" ? "trước" : "sau"} CCCD/CMND
                </label>
                <div
                  className={`relative w-full h-[140px] border border-theme rounded-theme flex flex-col items-center justify-center bg-brand-surface-soft transition-colors ${
                    isLocked ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-brand-surface'
                  }`}
                  onClick={() => !isLocked && document.getElementById(`cccd-${side}`)?.click()}
                >
                  {userInfo.identityCard[side as "frontImage" | "backImage"] ? (
                    <img
                      src={userInfo.identityCard[side as "frontImage" | "backImage"]}
                      alt={`CCCD mặt ${side === "frontImage" ? "trước" : "sau"}`}
                      className="w-full h-full object-contain rounded-theme"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-brand-text-muted">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-8 h-8 mb-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12V3m0 0l-3 3m3-3l3 3" />
                      </svg>
                      <span className="text-xs text-center">Click để tải ảnh</span>
                    </div>
                  )}

                  <input
                    type="file"
                    accept="image/*"
                    id={`cccd-${side}`}
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, `identityCard.${side}`)}
                    disabled={isLocked}
                  />
                  {isLocked && (
                    <div className="absolute inset-0 bg-black/30 rounded-theme flex items-center justify-center">
                      <div className="text-center text-white">
                        <svg className="w-8 h-8 mx-auto mb-1" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                        </svg>
                        <p className="text-xs font-semibold">Đã khóa</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              );
            })}

            {/* Student Card */}
            <div>
              <label className="block mb-2 text-xs text-brand-text-muted">
                Thẻ sinh viên
              </label>
              <div
                className={`relative w-full h-[140px] border border-theme rounded-theme flex flex-col items-center justify-center bg-brand-surface-soft transition-colors ${
                  (user?.studentCard?.image && !user.studentCard.image.startsWith('data:image')) ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:bg-brand-surface'
                }`}
                onClick={() => !(user?.studentCard?.image && !user.studentCard.image.startsWith('data:image')) && document.getElementById("student-card")?.click()}
              >
                {userInfo.studentCard.image ? (
                  <img
                    src={userInfo.studentCard.image}
                    alt="Thẻ sinh viên"
                    className="w-full h-full object-contain rounded-theme"
                  />
                ) : (
                  <div className="flex flex-col items-center text-brand-text-muted">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-8 h-8 mb-1"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12V3m0 0l-3 3m3-3l3 3" />
                    </svg>
                    <span className="text-xs text-center">Click để tải ảnh</span>
                  </div>
                )}

                <input
                  type="file"
                  accept="image/*"
                  id="student-card"
                  className="hidden"
                  onChange={(e) => handleFileUpload(e, "studentCard.image")}
                  disabled={!!(user?.studentCard?.image && !user.studentCard.image.startsWith('data:image'))}
                />
                {(user?.studentCard?.image && !user.studentCard.image.startsWith('data:image')) && (
                  <div className="absolute inset-0 bg-black/30 rounded-theme flex items-center justify-center">
                    <div className="text-center text-white">
                      <svg className="w-8 h-8 mx-auto mb-1" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                      </svg>
                      <p className="text-xs font-semibold">Đã khóa</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Button cập nhật */}
        <div className="flex justify-end pt-4 border-t border-theme">
          <Button size="sm" onClick={handleSave} disabled={isLoading}>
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
