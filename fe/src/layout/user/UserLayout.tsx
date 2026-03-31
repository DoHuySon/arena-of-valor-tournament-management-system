import { Outlet } from "react-router";
import { TournamentHeaderProvider } from "../../context/TournamentHeaderContext";
import UserHeader from "./UserHeader";
import UserFooter from "./UserFooter";

const UserLayout: React.FC = () => {
    return (
        <TournamentHeaderProvider>
      <div className="user-layout-container min-h-screen flex flex-col bg-brand-bg-main w-full">
                <UserHeader />
                <main className="flex-1 p-4 mx-auto w-full max-w-screen-xl lg:max-w-screen-lg xl:max-w-screen-xl 2xl:max-w-[1400px] md:p-6 lg:p-8">
                    <div className="max-w-full mx-auto">
                        <Outlet />
                    </div>
                </main>
        <UserFooter />
            </div>
        </TournamentHeaderProvider>
    );
};

export default UserLayout;