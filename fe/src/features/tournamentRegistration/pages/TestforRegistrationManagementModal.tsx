import { useState } from "react";
import RegistrationManagementModal from "../components/teamRegistrationManage/modals/RegistrationManagementModal";

export default function TestRegistrationManagementPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <div className="p-8 bg-gray-800 min-h-screen">
            <h2 className="text-white text-2xl font-bold">Test Page: Registration Management</h2>
            <p className="text-gray-400 mt-2">This page is for testing the main team registration management modal.</p>
            
            <button
                onClick={() => setIsModalOpen(true)}
                className="mt-6 bg-purple-600 hover:bg-purple-500 text-white font-semibold px-5 py-3 rounded-lg transition-colors"
            >
                Mở Modal Quản lý Đội
            </button>

            {/* Render Modal và truyền vào các ID giả để test.
                Bạn có thể thay đổi các giá trị này để test với các team/giải đấu khác nhau.
            */}
            <RegistrationManagementModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                teamId={5} // ID của team đang được quản lý
                registrationId={1} // ID của đơn đăng ký
                tournamentId={4} // ID của giải đấu
            />
        </div>
    );
}