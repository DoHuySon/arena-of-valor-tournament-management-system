import { useState } from "react";
import TournamentRegistrationModal from "../components/TournamentRegistrationModal";

export default function TestPage() {
    const [open, setOpen] = useState(false);

    return (
        <div className="p-8">
            <h2 className="text-white">Tournament registration test</h2>
            <button
                onClick={() => setOpen(true)}
                className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg"
            >
                Mở modal đăng ký
            </button>

            <TournamentRegistrationModal
                isOpen={open}
                onClose={() => setOpen(false)}
                tournamentId={1}
            />
        </div>
    );
}
