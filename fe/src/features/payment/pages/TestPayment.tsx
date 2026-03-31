import React, { useState } from 'react';
import PayOSEmbeddedButton from '../components/PayOSEmbeddedButton';

const TestPayment: React.FC = () => {
    const [logs, setLogs] = useState<string[]>([]);

    const addLog = (message: string) => {
        const timestamp = new Date().toLocaleTimeString();
        setLogs(prev => [`[${timestamp}] ${message}`, ...prev]);
    };

    const handlePaymentCancel = () => {
        addLog('❌ Người dùng đã HỦY thanh toán');
        console.log('Payment cancelled by user');
    };

    const handlePaymentSuccess = () => {
        addLog('✅ Thanh toán THÀNH CÔNG');
        console.log('Payment successful');
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">
                        Test PayOS Payment
                    </h1>
                    <p className="text-gray-600">
                        Trang test chức năng thanh toán với PayOS
                    </p>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
                    <h2 className="text-lg font-semibold text-blue-800 mb-4">
                        Thông tin test:
                    </h2>
                    <div className="space-y-2 text-gray-700">
                        <div className="flex items-center">
                            <span className="font-medium w-32">Tournament ID:</span>
                            <span className="bg-white px-3 py-1 rounded border">1</span>
                        </div>
                        <div className="flex items-center">
                            <span className="font-medium w-32">Team ID:</span>
                            <span className="bg-white px-3 py-1 rounded border">1</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="border-t border-gray-200 pt-6">
                        <h3 className="text-lg font-semibold text-gray-800 mb-4">
                            Test Button Styles:
                        </h3>

                        {/* Default Style */}
                        <div className="mb-6">
                            <p className="text-sm text-gray-600 mb-2">Default Style (với callbacks):</p>
                            <PayOSEmbeddedButton
                                tournamentId={8}
                                teamId={15}
                                onCancel={handlePaymentCancel}
                                onSuccess={handlePaymentSuccess}
                            />
                        </div>

                        {/* Custom Style 1 */}
                        <div className="mb-6">
                            <p className="text-sm text-gray-600 mb-2">Custom Style - Green:</p>
                            <PayOSEmbeddedButton
                                tournamentId={1}
                                teamId={1}
                                onCancel={handlePaymentCancel}
                                onSuccess={handlePaymentSuccess}
                                className="w-full px-6 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-semibold hover:from-green-700 hover:to-emerald-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                Thanh toán ngay - Style 1
                            </PayOSEmbeddedButton>
                        </div>

                        {/* Custom Style 2 */}
                        <div className="mb-6">
                            <p className="text-sm text-gray-600 mb-2">Custom Style - Purple:</p>
                            <PayOSEmbeddedButton
                                tournamentId={1}
                                teamId={1}
                                onCancel={handlePaymentCancel}
                                onSuccess={handlePaymentSuccess}
                                className="w-full px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                            >
                                🎮 Đăng ký giải đấu
                            </PayOSEmbeddedButton>
                        </div>

                        {/* Custom Style 3 */}
                        <div className="mb-6">
                            <p className="text-sm text-gray-600 mb-2">Custom Style - Orange:</p>
                            <PayOSEmbeddedButton
                                tournamentId={1}
                                teamId={1}
                                onCancel={handlePaymentCancel}
                                onSuccess={handlePaymentSuccess}
                                className="w-full px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl font-bold text-lg hover:from-orange-600 hover:to-red-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 shadow-xl"
                            >
                                💳 Thanh toán phí tham gia
                            </PayOSEmbeddedButton>
                        </div>
                    </div>
                </div>

                {/* Activity Logs */}
                <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        Activity Logs (Callbacks):
                    </h4>
                    <div className="bg-white rounded border border-gray-300 p-3 max-h-40 overflow-y-auto">
                        {logs.length === 0 ? (
                            <p className="text-sm text-gray-400 italic">Chưa có hoạt động nào...</p>
                        ) : (
                            <div className="space-y-1">
                                {logs.map((log, index) => (
                                    <div key={index} className="text-sm font-mono text-gray-700 border-b border-gray-100 pb-1">
                                        {log}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <h4 className="text-sm font-semibold text-yellow-800 mb-2">
                        ⚠️ Lưu ý:
                    </h4>
                    <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside">
                        <li>Đây là trang test, sử dụng dữ liệu giả (teamId=1, tournamentId=1)</li>
                        <li>Kiểm tra console và Activity Logs để xem callback events</li>
                        <li>Click nút X để đóng popup, sẽ có confirm trước khi hủy</li>
                        <li>Sau khi thanh toán thành công, sẽ redirect về trang chủ</li>
                        <li>Callback <code className="bg-yellow-100 px-1 rounded">onCancel</code> được gọi khi người dùng hủy</li>
                        <li>Callback <code className="bg-yellow-100 px-1 rounded">onSuccess</code> được gọi khi thanh toán thành công</li>
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default TestPayment;
