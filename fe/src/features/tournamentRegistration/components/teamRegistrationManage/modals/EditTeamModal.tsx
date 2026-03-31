import axiosInstance from "../../../../../api/axios";
import { useState, useEffect } from "react";
import { FiX, FiSave, FiLoader } from "react-icons/fi";
import { toast } from "react-toastify";
import teamService from "../../../services/teamService";
import { createPortal } from "react-dom";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teamId: number;
  currentName: string;
  currentLogo?: string;
  onSuccess: () => void;
}

export default function EditTeamModal({
  isOpen,
  onClose,
  teamId,
  currentName,
  currentLogo,
  onSuccess,
}: Props) {
  const [name, setName] = useState(currentName);
  const [logoUrl, setLogoUrl] = useState(currentLogo || "");
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedImagesInSession, setUploadedImagesInSession] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      setName(currentName);
      setLogoUrl(currentLogo || "");
      setUploadedImagesInSession([]); // Reset tracking when modal opens
    }
  }, [isOpen, currentName, currentLogo]);

  if (!isOpen) return null;

  // Helper to delete image from Cloudinary
  const deleteImageFromCloudinary = async (imageUrl: string) => {
    try {
      await axiosInstance.delete("/api/cloudinary/delete", {
        params: { imageUrl },
      });
      console.log("Deleted image from Cloudinary:", imageUrl);
    } catch (error) {
      console.error("Failed to delete image:", error);
      // Don't show toast to avoid bothering user
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn file ảnh");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Kích thước ảnh không được vượt quá 5MB");
      return;
    }

    setIsUploading(true);
    const tempUrl = URL.createObjectURL(file);
    const previousLogoUrl = logoUrl; // Store before uploading
    setLogoUrl(tempUrl); // Show preview immediately

    const formData = new FormData();
    formData.append("file", file);

    try {
      // Sử dụng axiosInstance để tận dụng cấu hình base URL và token
      // Backend trả về String URL trực tiếp
      const response = await axiosInstance.post<string>(
        "/api/cloudinary/upload", 
        formData,
        {
          // Không set Content-Type thủ công để axios/browser tự xử lý boundary
          onUploadProgress: (progressEvent: any) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / (progressEvent.total || 1)
            );
            setUploadProgress(percentCompleted);
          },
        }
      );

      // Backend trả về URL dạng string trong response.data
      const uploadedUrl = response.data;
      
      setLogoUrl(uploadedUrl);
      
      // Delete previous uploaded image if exists (not the original currentLogo)
      if (previousLogoUrl && previousLogoUrl !== currentLogo && previousLogoUrl !== tempUrl) {
        await deleteImageFromCloudinary(previousLogoUrl);
        // Remove from tracking
        setUploadedImagesInSession(prev => prev.filter(url => url !== previousLogoUrl));
      }
      
      // Track new uploaded image
      setUploadedImagesInSession(prev => [...prev, uploadedUrl]);
      
      toast.success("Tải ảnh lên thành công");
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Tải ảnh lên thất bại");
      setLogoUrl(previousLogoUrl); // Revert to previous
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      URL.revokeObjectURL(tempUrl);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Tên đội không được để trống");
      return;
    }
    if (trimmedName.length < 3) {
      toast.error("Tên đội phải có ít nhất 3 ký tự");
      return;
    }
    if (trimmedName.length > 50) {
      toast.error("Tên đội không được quá 50 ký tự");
      return;
    }

    // Check if there are any changes
    const hasNameChanged = trimmedName !== currentName;
    const hasLogoChanged = logoUrl.trim() !== (currentLogo || "");
    
    if (!hasNameChanged && !hasLogoChanged) {
      toast.info("Không có thay đổi nào để lưu");
      return;
    }

    setIsLoading(true);
    try {
      await teamService.updateTeamInfo(teamId, {
        name: name.trim(),
        logoUrl: logoUrl.trim() || undefined,
      });
      
      // Save successful - clear tracking list (images are now used, no need to delete)
      setUploadedImagesInSession([]);
      
      toast.success("Cập nhật thông tin đội thành công");
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Cập nhật thất bại");
    } finally {
      setIsLoading(false);
    }
  };

  // Cleanup unused images when modal closes without saving
  const handleClose = async () => {
    if (uploadedImagesInSession.length > 0) {
      console.log(`Cleaning up ${uploadedImagesInSession.length} unused images...`);
      // Delete in parallel for faster cleanup
      await Promise.allSettled(
        uploadedImagesInSession.map(url => deleteImageFromCloudinary(url))
      );
      setUploadedImagesInSession([]);
    }
    onClose();
  };

  return createPortal(
    <div className="fixed inset-0 bg-[#020617]/80 backdrop-blur-md z-[80] flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-[#0b101b] border border-[#c8aa6e]/30 rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#c8aa6e]/30 bg-[#0b1426]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1e2328] border border-[#c8aa6e] rounded flex items-center justify-center text-[#c8aa6e]">
              <FiSave className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#f0e6d2] uppercase tracking-wide">Chỉnh sửa thông tin đội</h3>
              <p className="text-[10px] text-slate-400">Cập nhật tên và logo đội</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-slate-400 hover:text-white transition-colors p-1"
          >
            <FiX className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 bg-[#010a13]/50">
          <div>
            <label className="block text-xs font-bold text-[#f0e6d2] mb-2 uppercase tracking-wide">
              Tên đội <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={50}
              title={name}
              className="w-full bg-[#1e2328] border border-[#c8aa6e]/20 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#c8aa6e] transition-colors placeholder-slate-500"
              placeholder="Nhập tên đội (tối đa 50 ký tự)..."
              disabled={isLoading}
            />
            <p className="text-[10px] text-slate-500 mt-1.5">{name.length}/50 ký tự</p>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#f0e6d2] mb-2 uppercase tracking-wide">
              Logo Đội
            </label>
            
            <div className="flex items-start gap-4">
              {/* Logo Preview & Upload Trigger */}
              <div className="relative group">
                <div className="w-24 h-24 rounded-xl border border-[#c8aa6e]/20 overflow-hidden bg-[#1e2328] flex items-center justify-center">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="Logo Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-slate-500 text-xs text-center px-2">
                      Chưa có logo
                    </div>
                  )}
                  
                  {/* Overlay for upload */}
                  <label className="absolute inset-0 bg-black/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                    <span className="text-[#c8aa6e] text-xs font-bold uppercase">Thay đổi</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileUpload}
                      disabled={isLoading || isUploading}
                    />
                  </label>
                </div>
                
                {isUploading && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 rounded-xl backdrop-blur-sm">
                    <FiLoader className="w-8 h-8 text-[#c8aa6e] animate-spin mb-2" />
                    <div className="w-16 h-1 bg-white/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-[#c8aa6e] transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <span className="text-xs text-white mt-1 font-medium">{uploadProgress}%</span>
                  </div>
                )}
              </div>

              <div className="flex-1">
                <p className="text-xs text-slate-400 mb-2">
                  Tải lên logo mới cho đội của bạn.
                </p>
                <p className="text-[10px] text-slate-500">
                  Hỗ trợ: JPG, PNG, GIF. Tối đa 5MB.
                </p>
                
                <label className="mt-3 inline-flex items-center px-3 py-1.5 bg-[#1e2328] hover:bg-[#c8aa6e]/10 border border-[#c8aa6e]/20 hover:border-[#c8aa6e]/50 rounded-lg text-xs text-slate-300 cursor-pointer transition-all">
                  <span>Chọn ảnh...</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={isLoading || isUploading}
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5 mt-6">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading || isUploading}
              className="px-5 py-2 text-xs font-bold bg-[#c8aa6e] hover:bg-[#d4b978] text-[#0b101b] rounded-lg transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-[#c8aa6e]/20"
            >
              {isLoading ? (
                <>
                  <FiLoader className="w-4 h-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <FiSave className="w-4 h-4" />
                  Lưu thay đổi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
