import React, { useState } from 'react';
import { TeamFinderModal } from '../components/TeamFinderModal';

export const TeamFinderDemo: React.FC = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <div className="space-y-4">


                <div className="flex justify-center">
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-lg
                       hover:from-purple-600 hover:to-blue-600 transition-all duration-200 font-medium
                       shadow-lg hover:shadow-purple-500/25 transform hover:scale-105"
                    >
                        Mở Team Finder Modal
                    </button>
                </div>
            </div>

            <TeamFinderModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                userId={6}
                tournamentId={18}
            />

        </div>
    );
};
