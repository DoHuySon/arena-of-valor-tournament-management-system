// src/tournamentLeader/components/tournament/fields/BannerUpload.tsx
import { useState } from 'react';
import axiosInstance from "../../../../../api/axios"
import { FaImage } from 'react-icons/fa';

interface Props {
    setValue: any;
    errors: any;
    bannerPreview: string | null;
    setBannerPreview: (url: string | null) => void;
}

export const BannerUpload = ({ setValue, errors, bannerPreview, setBannerPreview }: Props) => {
    const [isUploading, setIsUploading] = useState(false);
    const [progress, setProgress] = useState(0);

    const upload = async (file: File) => {
        setIsUploading(true);
        const temp = URL.createObjectURL(file);
        setBannerPreview(temp);

        const form = new FormData();
        form.append('file', file);

        try {
            const token = localStorage.getItem('accessToken');
            const { data } = await axiosInstance.post('/api/cloudinary/upload', form, {
                headers: { Authorization: `Bearer ${token}` },
                onUploadProgress: e => setProgress(Math.round((e.loaded * 100) / (e.total ?? 1))),
            });

            const url = data.secure_url || data.url || data.data?.url || data;
            setValue('bannerUrl', url);
            setBannerPreview(url);
        } catch (err: any) {
            alert(err.response?.data?.message || 'Upload failed');
        } finally {
            setIsUploading(false);
            setProgress(0);
            URL.revokeObjectURL(temp);
        }
    };

    return (
        <div>
            <label className="flex items-center text-brand-text-main font-semibold mb-3 text-sm">
                <FaImage className="mr-2 text-brand-accent" /> Banner
            </label>
            <div className="flex items-center gap-4">
                <input
                    type="file"
                    accept="image/*"
                    onChange={e => e.target.files?.[0] && upload(e.target.files[0])}
                    className={`input-theme w-full ${errors?.bannerUrl ? 'border-error-500 focus:border-error-500 focus:ring-error-500/30' : ''}`}
                />
                {isUploading && <div className="text-brand-text-main">Uploading: {progress}%</div>}
            </div>
            {errors?.bannerUrl && <p className="mt-2 text-sm text-error-300">{errors.bannerUrl.message}</p>}
            {bannerPreview && <div className="mt-4"><img src={bannerPreview} alt="preview" className="w-full h-48 object-cover rounded-theme border border-theme" /></div>}
        </div>
    );
};
