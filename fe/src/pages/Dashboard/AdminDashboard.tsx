import React from "react";

const AdminDashboard: React.FC = () => {
    return (
        <div className="mx-auto max-w-7xl">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 xl:grid-cols-4 2xl:gap-7.5">
                {/* Header */}
                <div className="col-span-full">
                    <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card md:p-6 xl:p-9">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold text-dark dark:text-white">
                                    Admin Dashboard
                                </h1>
                                <p className="text-body-color dark:text-dark-6">
                                    System overview and management console
                                </p>
                            </div>
                            <button className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-center font-medium text-white hover:bg-opacity-90">
                                System Settings
                            </button>
                        </div>
                    </div>
                </div>

                {/* Admin Stats */}
                <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card md:p-6 xl:p-9">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-bold text-dark dark:text-white">1,247</h3>
                            <p className="text-sm text-body-color dark:text-dark-6">Total Users</p>
                        </div>
                        <div className="rounded-full bg-primary/10 p-2">
                            <svg className="h-6 w-6 text-primary" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M9 6a3 3 0 11-6 0 3 3 0 016 0zM17 6a3 3 0 11-6 0 3 3 0 016 0zM12.93 17c.046-.327.07-.66.07-1a6.97 6.97 0 00-1.5-4.33A5 5 0 0119 16v1h-6.07zM6 11a5 5 0 015 5v1H1v-1a5 5 0 015-5z" />
                            </svg>
                        </div>
                    </div>
                </div>

                <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card md:p-6 xl:p-9">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-bold text-dark dark:text-white">45</h3>
                            <p className="text-sm text-body-color dark:text-dark-6">Total Tournaments</p>
                        </div>
                        <div className="rounded-full bg-blue-100 p-2">
                            <svg className="h-6 w-6 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 1.414L10.586 9.5 9.293 10.793a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                </div>

                <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card md:p-6 xl:p-9">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-bold text-dark dark:text-white">$12,450</h3>
                            <p className="text-sm text-body-color dark:text-dark-6">Monthly Revenue</p>
                        </div>
                        <div className="rounded-full bg-green-100 p-2">
                            <svg className="h-6 w-6 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M4 4a2 2 0 00-2 2v4a2 2 0 002 2V6h10a2 2 0 00-2-2H4zm2 6a2 2 0 012-2h8a2 2 0 012 2v4a2 2 0 01-2 2H8a2 2 0 01-2-2v-4zm6 4a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                </div>

                <div className="rounded-[10px] border border-stroke bg-white p-4 shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card md:p-6 xl:p-9">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-2xl font-bold text-dark dark:text-white">98.5%</h3>
                            <p className="text-sm text-body-color dark:text-dark-6">System Uptime</p>
                        </div>
                        <div className="rounded-full bg-yellow-100 p-2">
                            <svg className="h-6 w-6 text-yellow-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM3 10a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H4a1 1 0 01-1-1v-6zM14 9a1 1 0 00-1 1v6a1 1 0 001 1h2a1 1 0 001-1v-6a1 1 0 00-1-1h-2z" clipRule="evenodd" />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* System Overview */}
                <div className="col-span-full xl:col-span-2">
                    <div className="rounded-[10px] border border-stroke bg-white shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card">
                        <div className="px-4 py-6 md:px-6 xl:px-9">
                            <h4 className="text-body-2xlg font-bold text-dark dark:text-white">
                                Recent System Activities
                            </h4>
                        </div>

                        <div className="px-4 pb-6 md:px-6 xl:px-9">
                            <div className="space-y-4">
                                {[
                                    { action: "New tournament leader registered", user: "john.doe@email.com", time: "2 minutes ago", type: "user" },
                                    { action: "Tournament 'Spring Championship' completed", user: "System", time: "1 hour ago", type: "tournament" },
                                    { action: "Payment processed", user: "Payment Gateway", time: "3 hours ago", type: "payment" },
                                    { action: "System backup completed", user: "System", time: "6 hours ago", type: "system" },
                                ].map((activity, index) => (
                                    <div key={index} className="flex items-center space-x-4 rounded-lg border border-stroke p-4 dark:border-dark-3">
                                        <div className={`rounded-full p-2 ${activity.type === 'user' ? 'bg-blue-100' :
                                                activity.type === 'tournament' ? 'bg-green-100' :
                                                    activity.type === 'payment' ? 'bg-yellow-100' : 'bg-gray-100'
                                            }`}>
                                            <svg className={`h-4 w-4 ${activity.type === 'user' ? 'text-blue-600' :
                                                    activity.type === 'tournament' ? 'text-green-600' :
                                                        activity.type === 'payment' ? 'text-yellow-600' : 'text-gray-600'
                                                }`} fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.293l-3-3a1 1 0 00-1.414 1.414L10.586 9.5 9.293 10.793a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm font-medium text-dark dark:text-white">
                                                {activity.action}
                                            </p>
                                            <p className="text-xs text-body-color dark:text-dark-6">
                                                {activity.user} • {activity.time}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="col-span-full xl:col-span-2">
                    <div className="rounded-[10px] border border-stroke bg-white shadow-1 dark:border-dark-3 dark:bg-gray-dark dark:shadow-card">
                        <div className="px-4 py-6 md:px-6 xl:px-9">
                            <h4 className="text-body-2xlg font-bold text-dark dark:text-white">
                                System Statistics
                            </h4>
                        </div>

                        <div className="px-4 pb-6 md:px-6 xl:px-9">
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Active Users Today</span>
                                    <span className="text-sm font-semibold text-dark dark:text-white">342</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Tournament Leaders</span>
                                    <span className="text-sm font-semibold text-dark dark:text-white">28</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Ongoing Tournaments</span>
                                    <span className="text-sm font-semibold text-dark dark:text-white">12</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Server Response Time</span>
                                    <span className="text-sm font-semibold text-green-600">45ms</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Database Queries/min</span>
                                    <span className="text-sm font-semibold text-dark dark:text-white">1,247</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-body-color dark:text-dark-6">Storage Used</span>
                                    <span className="text-sm font-semibold text-yellow-600">67.2%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;