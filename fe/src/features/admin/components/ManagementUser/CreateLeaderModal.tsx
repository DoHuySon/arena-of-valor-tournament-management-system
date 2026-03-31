import React, { useState } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';

interface CreateLeaderModalProps {
    isOpen: boolean;
    onClose: () => void;
    // Chỉ cần email, trả về success + message để hiển thị
    onCreate: (email: string) => Promise<{ success: boolean; message: string }>;
}

export const CreateLeaderModal: React.FC<CreateLeaderModalProps> = ({
                                                                        isOpen,
                                                                        onClose,
                                                                        onCreate,
                                                                    }) => {
    const [email, setEmail] = useState('');
    const [loading, setLoading] = useState(false);
    const [, setMessage] = useState('');

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim()) return;

        setMessage('');
        setLoading(true);

        const result = await onCreate(email.trim());

        if (result.success) {
            setMessage(result.message || 'Cấp quyền Tournament Leader thành công!');
            setTimeout(() => {
                onClose();
                setEmail('');
                setMessage('');
            }, 1500);
        } else {
            setMessage(result.message || 'Có lỗi xảy ra, vui lòng thử lại.');
        }

        setLoading(false);
    };

    const handleClose = () => {
        if (!loading) {
            onClose();
            setEmail('');
            setMessage('');
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={handleClose}
            title="Cấp quyền Tournament Leader"
            size="lg"
        >
            <form onSubmit={handleSubmit} className="space-y-6 max-w-sm mx-auto">
                <div>
                    <label htmlFor="leaderEmail" className="block text-sm font-medium text-gray-700 mb-2">
                        Email người dùng
                    </label>
                    <input
                        type="email"
                        id="leaderEmail"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nhập email của người dùng..."
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        required
                        disabled={loading}
                        autoFocus
                    />
                </div>

                <div className="flex justify-end gap-3 pt-3">
                    <Button
                        type="button"
                        variant="secondary"
                        onClick={handleClose}
                        disabled={loading}
                    >
                        Hủy
                    </Button>
                    <Button
                        type="submit"
                        variant="primary"
                        disabled={loading || !email.trim()}
                    >
                        {loading ? 'Đang xử lý...' : 'Cấp quyền Leader'}
                    </Button>
                </div>

                <p className="text-xs text-gray-500 text-center mt-4 italic">
                    Tài khoản được tạo sẽ có vai trò Tournament Leader mặc định và được kích hoạt.
                </p>
            </form>
        </Modal>
    );
};