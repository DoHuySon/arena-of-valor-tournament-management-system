import { usePayOS } from '@payos/payos-checkout';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import paymentService from '../services/paymentService';

type Props = {
    tournamentId: number;
    teamId: number;
    className?: string;
    children?: React.ReactNode;
    onCancel: () => void;
    onSuccess: () => void;
    onError?: (error: string) => void; // ⭐ Callback khi có lỗi tạo payment link
};



const PayOSEmbeddedButton: React.FC<Props> = ({ tournamentId, teamId, className, children, onCancel, onSuccess, onError }) => {
    const [loading, setLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const navigate = useNavigate();
    const hasOpened = useRef(false);

    // Tạo unique ID cho mỗi instance
    const elementId = useRef(`payos-checkout-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`).current;

    const [payOSConfig, setPayOSConfig] = useState({
        RETURN_URL: `${window.location.origin}/payos-return`,
        ELEMENT_ID: elementId,
        CHECKOUT_URL: '',
        embedded: true,
        onSuccess: () => {
            // Thanh toán thành công
            setIsOpen(false);
            onSuccess();
            setTimeout(() => {
                navigate('/');
            }, 3000);
        },
        onClose: () => {
            // Đóng popup thanh toán
            setIsOpen(false);
        }
    });

    const { open, exit } = usePayOS(payOSConfig);

    const handleClosePayment = () => {
        // Hiển thị confirm dialog
        setShowConfirm(true);
    };

    const handleConfirmCancel = async () => {
        setShowConfirm(false);
        setIsOpen(false);
        hasOpened.current = false;
        exit();

        // Gọi API cancel transaction
        try {
            await paymentService.cancelTransaction(tournamentId, teamId);
            console.log('Transaction cancelled successfully');
        } catch (error) {
            console.error('Error cancelling transaction:', error);
            // Vẫn tiếp tục flow hủy dù API fail
        }

        onCancel();
        toast.error('Bạn đã hủy thanh toán');
    };

    const handleCancelConfirm = () => {
        // Người dùng không muốn hủy, tiếp tục thanh toán
        setShowConfirm(false);
    };

    const handleCreatePaymentLink = async () => {
        try {
            setLoading(true);
            exit(); // Đóng popup cũ nếu có

            let response;
            try {
                // Gọi API backend để tạo link thanh toán sử dụng paymentService
                response = await paymentService.createPaymentForRegistration(
                    tournamentId,
                    teamId
                );
            } catch (error: any) {
                // Axios throw error khi status !== 2xx, nhưng response vẫn có trong error.response
                if (error?.response?.data) {
                    response = error.response.data;
                } else {
                    throw error; // Re-throw nếu không có response data
                }
            }

            // Kiểm tra response code
            if (response.code !== 200) {
                throw new Error(response.message || 'Không thể tạo link thanh toán');
            }

            const checkoutUrlFromBackend = response.data;

            if (!checkoutUrlFromBackend) {
                throw new Error('Không nhận được link thanh toán từ server');
            }

            // Cập nhật config với checkout URL mới
            setPayOSConfig(prev => ({
                ...prev,
                CHECKOUT_URL: checkoutUrlFromBackend
            }));

            setIsOpen(true);

        } catch (error: any) {
            console.error('Error creating payment link:', error);

            // Extract error message
            let errorMessage = 'Có lỗi xảy ra khi tạo link thanh toán';

            if (error?.response?.data?.message) {
                // Axios error với RestResponse trong body
                errorMessage = error.response.data.message;
            } else if (error?.message) {
                // Error message từ throw new Error()
                errorMessage = error.message;
            }

            console.log('Extracted error message:', errorMessage);

            // Gọi callback onError nếu được provide
            if (onError) {
                onError(errorMessage);
            } else {
                // Fallback: hiển thị toast nếu không có callback
                toast.error(errorMessage);
            }
        } finally {
            setLoading(false);
        }
    };

    // Mở popup PayOS khi có checkout URL mới
    useEffect(() => {
        if (payOSConfig.CHECKOUT_URL && isOpen && !hasOpened.current) {
            // Delay nhỏ để đảm bảo DOM đã render
            const timer = setTimeout(() => {
                hasOpened.current = true;
                open();
            }, 100);

            return () => {
                clearTimeout(timer);
            };
        }

        // Reset khi đóng
        if (!isOpen) {
            hasOpened.current = false;
        }
    }, [payOSConfig.CHECKOUT_URL, isOpen, open]);

    // Lock body scroll khi modal mở - giống như Modal component
    useEffect(() => {
        if (isOpen || showConfirm) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }

        return () => {
            document.body.style.overflow = "unset";
        };
    }, [isOpen, showConfirm]);

    return (
        <>
            <button
                type="button"
                className={className || 'px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed'}
                onClick={handleCreatePaymentLink}
                disabled={loading}
            >
                {loading ? (
                    <span className="flex items-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        Đang xử lý...
                    </span>
                ) : (
                    children || 'Thanh toán'
                )}
            </button>

            {/* Container cho embedded PayOS popup - Render ở body level */}
            {isOpen && createPortal(
                <div className="fixed inset-0 flex items-center justify-center p-4 modal z-99999 animate-fadeIn">
                    {/* Backdrop with blur effect - giống TournamentRegistration */}
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-xs"></div>

                    {/* Modal Content - wrapper cho PayOS */}
                    <div
                        className="relative w-full max-w-2xl transform transition-all duration-300 ease-out animate-slideUp"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Nút đóng */}
                        <button
                            onClick={handleClosePayment}
                            className="absolute -right-3 -top-3 z-[10000] flex h-10 w-10 items-center justify-center rounded-full bg-white text-gray-600 shadow-xl transition-all border border-gray-200 hover:scale-110"
                            aria-label="Đóng"
                        >
                            <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <path
                                    fillRule="evenodd"
                                    clipRule="evenodd"
                                    d="M6.04289 16.5413C5.65237 16.9318 5.65237 17.565 6.04289 17.9555C6.43342 18.346 7.06658 18.346 7.45711 17.9555L11.9987 13.4139L16.5408 17.956C16.9313 18.3466 17.5645 18.3466 17.955 17.956C18.3455 17.5655 18.3455 16.9323 17.955 16.5418L13.4129 11.9997L17.955 7.4576C18.3455 7.06707 18.3455 6.43391 17.955 6.04338C17.5645 5.65286 16.9313 5.65286 16.5408 6.04338L11.9987 10.5855L7.45711 6.0439C7.06658 5.65338 6.43342 5.65338 6.04289 6.0439C5.65237 6.43442 5.65237 7.06759 6.04289 7.45811L10.5845 11.9997L6.04289 16.5413Z"
                                    fill="currentColor"
                                />
                            </svg>
                        </button>

                        {/* PayOS embedded container - fix cứng height */}
                        <div
                            id={elementId}
                            className="w-full rounded-2xl shadow-2xl overflow-hidden"
                            style={{ height: '350px', zoom: 1.3 }}
                        />
                    </div>
                </div>,
                document.body
            )}

            {/* Confirm Dialog - Match với TournamentRegistration style */}
            {showConfirm && createPortal(
                <div className="fixed inset-0 flex items-center justify-center p-4 modal z-[100000] animate-fadeIn">
                    {/* Backdrop with blur effect */}
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-xs"></div>

                    {/* Modal Content */}
                    <div
                        className="relative bg-white/10 border border-white/20 rounded-2xl shadow-xl backdrop-blur-xl w-full max-w-md p-6 transform transition-all duration-300 ease-out animate-slideUp"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-3 mb-4">
                            <div className="flex-shrink-0 w-12 h-12 rounded-full bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center">
                                <svg className="w-6 h-6 text-yellow-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div>
                                <h3 className="text-lg font-semibold text-white">
                                    Xác nhận hủy thanh toán
                                </h3>
                            </div>
                        </div>

                        <p className="text-white/80 mb-6">
                            Bạn có chắc chắn muốn hủy thanh toán? Nếu hủy, bạn sẽ cần đăng ký lại từ đầu.
                        </p>

                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={handleCancelConfirm}
                                className="px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-lg font-medium transition-colors"
                            >
                                Tiếp tục thanh toán
                            </button>
                            <button
                                onClick={handleConfirmCancel}
                                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
                            >
                                Xác nhận hủy
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
};

export default PayOSEmbeddedButton;
