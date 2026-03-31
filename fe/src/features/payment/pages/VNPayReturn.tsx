import { useMemo } from "react";

const VnpayReturn = () => {
    const queryParams = useMemo(() => new URLSearchParams(window.location.search), []);
    const vnp_ResponseCode = queryParams.get("vnp_ResponseCode");
    const vnp_Amount = queryParams.get("vnp_Amount");
    const vnp_TxnRef = queryParams.get("vnp_TxnRef");

    let status = "";
    let reason = "";
    let isSuccess = false;
    if (vnp_ResponseCode === "00") {
        status = "Giao dịch thành công";
        isSuccess = true;
    } else {
        status = "Giao dịch thất bại";
        switch (vnp_ResponseCode) {
            case "07":
                reason = "Giao dịch bị nghi ngờ gian lận.";
                break;
            case "09":
                reason = "Thẻ/Tài khoản chưa đăng ký Internet Banking.";
                break;
            case "10":
                reason = "Nhập sai mật khẩu quá số lần quy định.";
                break;
            case "11":
                reason = "Hết hạn mức thanh toán.";
                break;
            case "12":
                reason = "Thẻ/Tài khoản bị khóa.";
                break;
            case "13":
                reason = "Không đủ số dư.";
                break;
            case "24":
                reason = "Khách hàng hủy giao dịch.";
                break;
            case "99":
                reason = "Lỗi không xác định hoặc hệ thống VNPay đang bảo trì.";
                break;
            default:
                reason = "Lý do khác hoặc không xác định.";
        }
    }

    return (
        <div className="w-full flex items-center justify-center py-16">
            <div className="bg-white rounded-xl  px-10 py-8 flex flex-col items-center gap-y-4 min-w-[340px] max-w-md border border-gray-100">
                <div className="mb-2">
                    {isSuccess ? (
                        <div className="flex items-center justify-center">
                            <div className="rounded-full bg-green-100 p-4 flex items-center justify-center animate-bounce-in">
                                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                                    <circle cx="24" cy="24" r="22" stroke="#16a34a" strokeWidth="3" fill="#e7fbe7" />
                                    <path d="M15 25L22 32L33 17" stroke="#16a34a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center">
                            <div className="rounded-full bg-red-100 p-4 flex items-center justify-center animate-bounce-in">
                                <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                                    <circle cx="24" cy="24" r="22" stroke="#dc2626" strokeWidth="3" fill="#fde7e7" />
                                    <path d="M17 17L31 31M31 17L17 31" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" />
                                </svg>
                            </div>
                        </div>
                    )}
                </div>
                <h2 className={`font-bold text-2xl text-center ${isSuccess ? "text-green-600" : "text-red-600"} animate-fade-in`}>
                    {status}
                </h2>
                <div className="text-lg text-gray-700 text-center">
                    Số tiền: <span className="font-semibold">{vnp_Amount ? `${Number(vnp_Amount) / 100} VNĐ` : "Không xác định"}</span>
                </div>
                <div className="text-sm text-gray-500 text-center">
                    Mã tham chiếu: <span className="font-mono">{vnp_TxnRef || "Không xác định"}</span>
                </div>
                {!isSuccess && (
                    <div className="text-red-500 text-base font-medium text-center animate-fade-in">
                        {reason}
                    </div>
                )}
            </div>
            <style>{`
                .animate-fade-in { animation: fadeIn 0.7s ease; }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: none; } }
                .animate-bounce-in { animation: bounceIn 0.7s cubic-bezier(.68,-0.55,.27,1.55); }
                @keyframes bounceIn { 0% { opacity: 0; transform: scale(0.7); } 60% { opacity: 1; transform: scale(1.1); } 100% { opacity: 1; transform: scale(1); } }
            `}</style>
        </div>
    );
};

export default VnpayReturn;
