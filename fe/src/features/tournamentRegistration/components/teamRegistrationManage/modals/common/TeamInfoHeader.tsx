import { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { TeamDetailDTO, TournamentRegistrationDTO } from "../../../../../../types/registration";
import teamService from "../../../../services/teamService";
import tournamentRegistrationService from "../../../../services/tournamentRegistrationService";
import axiosInstance from "../../../../../../api/axios";

interface Props {
  team: TeamDetailDTO;
  onRefresh: () => void;
  registration?: TournamentRegistrationDTO | null;
  registrationId?: number | null;
}

export default function TeamInfoHeader({ team, onRefresh, registration, registrationId }: Props) {
  const initialName = registration?.teamName ?? team.name;
  const initialLogo = registration?.logoUrl ?? team.logoUrl;

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(initialName || "");
  const [logoUrl, setLogoUrl] = useState(initialLogo || "");
  const [loading, setLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  // Realtime validation
  const [nameError, setNameError] = useState<string | null>(null);
  const [isCheckingName, setIsCheckingName] = useState(false);

  // Track uploaded images trong session edit hiện tại
  const [uploadedImagesInSession, setUploadedImagesInSession] = useState<string[]>([]);

  useEffect(() => {
    setName(initialName || "");
    setLogoUrl(initialLogo || "");
  }, [initialName, initialLogo]);

  // Cleanup khi component unmount (đóng modal mà chưa save)
  useEffect(() => {
    return () => {
      if (uploadedImagesInSession.length > 0) {
        console.log(`Component unmounting - cleaning up ${uploadedImagesInSession.length} unused images...`);
        // Cleanup async - không cần await vì component đã unmount
        uploadedImagesInSession.forEach(url => deleteImageFromCloudinary(url));
      }
    };
  }, [uploadedImagesInSession]);

  // Realtime check tên
  useEffect(() => {
    if (!isEditing || !name.trim() || name.trim() === initialName) {
      setNameError(null);
      return;
    }

    const debounceTimer = setTimeout(async () => {
      setIsCheckingName(true);
      try {
        const id = registration?.id ?? registrationId;
        if (!id) return;

        const response = await tournamentRegistrationService.checkTeamNameAvailability(
          id,
          name.trim()
        );

        if (!response.data) {
          setNameError("Tên này đã được sử dụng bởi đội khác trong giải đấu");
        } else {
          setNameError(null);
        }
      } catch (error) {
        console.error("Error checking name:", error);
      } finally {
        setIsCheckingName(false);
      }
    }, 500);

    return () => clearTimeout(debounceTimer);
  }, [name, isEditing, initialName, registration, registrationId]);

  // Upload logo qua Cloudinary
  const handleLogoUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await axiosInstance.post(
        "/api/cloudinary/upload",
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Backend trả về string URL trực tiếp trong response.data
      if (response.data && typeof response.data === "string") {
        const uploadedUrl = response.data;
        setLogoUrl(uploadedUrl);
        
        // Track ảnh đã upload để xóa nếu user cancel
        setUploadedImagesInSession(prev => [...prev, uploadedUrl]);
        
        toast.success("Upload logo thành công!");
      } else {
        toast.error("Upload thất bại: Response không hợp lệ");
      }
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(
        error?.response?.data?.message || error?.message || "Lỗi khi upload ảnh"
      );
    } finally {
      setIsUploading(false);
    }
  };

  // Delete ảnh từ Cloudinary
  const deleteImageFromCloudinary = async (imageUrl: string) => {
    try {
      await axiosInstance.delete("/api/cloudinary/delete", {
        params: { imageUrl },
      });
      console.log("Deleted image from Cloudinary:", imageUrl);
    } catch (error) {
      console.error("Failed to delete image:", error);
      // Không show toast để tránh làm phiền user
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Ảnh không được vượt quá 5MB");
      return;
    }

    if (!file.type.startsWith("image/")) {
      toast.error("Chỉ chấp nhận file ảnh");
      return;
    }

    handleLogoUpload(file);
  };

  const handleSave = async () => {
    if (!name?.trim()) {
      toast.error("Vui lòng nhập tên đội.");
      return;
    }

    if (nameError) {
      toast.error(nameError);
      return;
    }

    setLoading(true);
    try {
      if (registration?.id || registrationId) {
        const id = registration?.id ?? registrationId!;
        await tournamentRegistrationService.updateRegistrationTeamInfo(id, {
          teamName: name.trim(),
          teamLogoUrl: logoUrl?.trim() || null,
        });
        toast.success("Cập nhật thông tin đội thành công!");
      } else {
        // fallback: update team global if no registration context
        await teamService.updateTeamInfo(team.id, { name: name.trim(), logoUrl: logoUrl?.trim() || undefined });
        toast.success("Cập nhật thông tin đội thành công!");
      }
      
      // Save thành công → clear tracking list (ảnh đã được dùng, không cần xóa)
      setUploadedImagesInSession([]);
      
      setIsEditing(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Cập nhật thất bại.");
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    // Xóa tất cả ảnh đã upload trong session này
    if (uploadedImagesInSession.length > 0) {
      console.log(`Cleaning up ${uploadedImagesInSession.length} unused images...`);
      
      // Xóa parallel để nhanh hơn
      await Promise.allSettled(
        uploadedImagesInSession.map(url => deleteImageFromCloudinary(url))
      );
      
      setUploadedImagesInSession([]);
    }
    
    // Reset về giá trị ban đầu
    setName(initialName || "");
    setLogoUrl(initialLogo || "");
    setNameError(null);
    setIsEditing(false);
  };

  const displayLogo = logoUrl || `https://placehold.co/96x96/1A1A2E/FFFFFF?text=${(name?.[0] || 'T').toUpperCase()}`;

  return (
    <div className="flex items-center gap-3">
      {/* Logo với upload khi edit */}
      <div className="relative w-16 h-16 flex-shrink-0">
        <img
          src={displayLogo}
          alt={`Logo of ${name}`}
          className="w-full h-full rounded-lg object-cover border-2 border-white/10"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.onerror = null;
            target.src = `https://placehold.co/96x96/1A1A2E/FFFFFF?text=${(name?.[0] || 'T').toUpperCase()}`;
          }}
        />
        
        {isEditing && (
          <label
            htmlFor="logo-upload"
            className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-lg cursor-pointer opacity-0 hover:opacity-100 transition-opacity"
          >
            {isUploading ? (
              <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin border-white"></div>
            ) : (
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            )}
            <input
              id="logo-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </label>
        )}
      </div>

      <div className="min-w-0 flex-1">
        {!isEditing ? (
          <>
            <h3 className="text-xl font-bold text-white truncate" title={name}>
              {name}
            </h3>
            <button
              onClick={() => setIsEditing(true)}
              className="mt-1.5 text-xs text-gray-400 hover:text-purple-400 flex items-center gap-1 transition-colors group"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
              <span className="group-hover:underline">Chỉnh sửa</span>
            </button>
          </>
        ) : (
          <div className="space-y-2">
            {/* Tên đội với validation */}
            <div>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tên đội"
                className={`w-full bg-gray-800 text-white rounded-md px-3 py-2 text-sm border ${
                  nameError
                    ? "border-red-500 focus:border-red-500"
                    : "border-gray-600 focus:border-purple-500"
                } focus:outline-none`}
              />
              {isCheckingName && (
                <p className="text-xs text-gray-400 mt-1">
                  Đang kiểm tra tên...
                </p>
              )}
              {nameError && (
                <p className="text-xs text-red-400 mt-1">{nameError}</p>
              )}
            </div>

            {/* Nút action */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleSave}
                disabled={loading || isUploading || !!nameError || isCheckingName}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm transition-colors disabled:opacity-50 font-medium"
              >
                {loading ? "Đang lưu..." : "Lưu"}
              </button>
              <button
                onClick={handleCancel}
                disabled={loading || isUploading}
                className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 text-gray-200 rounded-md text-sm transition-colors"
              >
                Hủy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

