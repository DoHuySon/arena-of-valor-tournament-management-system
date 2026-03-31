import { Route, BrowserRouter as Router, Routes } from "react-router-dom";
import { default as ProtectedRoute } from "./components/auth/ProtectedRoute";
import PublicOnlyRoute from "./components/auth/PublicOnlyRoute";
import RoleBasedRedirect from "./components/common/RoleBasedRedirect";
import { ScrollToTop } from "./components/common/ScrollToTop";
import { TournamentProvider } from "./context/TournamentContext";
import AdminDashboard from "./features/admin/pages/AdminDashboard";
import ForgotPassword from "./features/auth/ForgotPassword";
import Login from "./features/auth/Login";
import Register from "./features/auth/Register";
import ResetPassword from "./features/auth/ResetPassword";
import SetPassword from "./features/auth/SetPassword";
import VerifyEmail from "./features/auth/VerifyEmail";
import { TournamentDashboard, TournamentManagement } from "./features/tournamentLeader";
import NotificationCenter from "./features/user/pages/NotificationCenter";
import AppLayout from "./layout/AppLayout";
import Forbidden from "./pages/OtherPage/Forbidden";
import NotFound from "./pages/OtherPage/NotFound";
import UserProfiles from "./pages/UserProfiles";

import { HelmetProvider } from "react-helmet-async";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import AdminManagePayout from "./features/admin/pages/AdminManagePayout";
import AdminManageRefund from "./features/admin/pages/AdminManageRefund";
import AdminManageReport from "./features/admin/pages/AdminManageReport";
import AdminManageTransaction from "./features/admin/pages/AdminManageTransaction";
import AdminUserManagement from "./features/admin/pages/AdminUserManagement";
import { BracketTab } from "./features/bracket/pages/BracketTab";
import Homepage from "./features/common/pages/Homepage";
import ListTournaments from "./features/common/pages/ListTournaments";
import PublicTournament from "./features/common/pages/PublicTournament";
import SearchResults from "./features/common/pages/SearchResults";
import PayOSReturn from "./features/payment/pages/PayOSReturn";
import TestPayment from "./features/payment/pages/TestPayment";
import VnpayReturn from "./features/payment/pages/VNPayReturn";
import RefereeCheckInPage from "./features/referee/pages/RefereeCheckInPage";
import RefereeWork from "./features/referee/RefereeWork";
import { TeamFinderDemo } from "./features/teamFinder/pages/TeamFinderDemo";
import MatchResultsPage from "./features/tournament/pages/MatchResultsPage";
import QuickResultsPage from "./features/tournament/pages/QuickResultsPage";
import TournamentFeedbackPage from "./features/tournament/pages/TournamentFeedbackPage";
import TournamentMatchResultsPage from "./features/tournament/pages/TournamentMatchResultsPage";
import CreateTournament from "./features/tournamentLeader/pages/CreateTournament";
import { SeasonManagement } from "./features/tournamentLeader/pages/SeasonManagement";
import TournamentLeaderReportsPage from "./features/tournamentLeader/pages/TournamentLeaderReportsPage";
import TestPage from "./features/tournamentRegistration/pages/Test";
import TestModal from "./features/tournamentRegistration/pages/TestforRegistrationManagementModal";
import BanDetailPage from "./features/user/pages/BanDetailPage";
import UserProfile from "./features/user/pages/UserProfile";
import UserLayout from "./layout/user/UserLayout";
import RefereeDashboard from "./pages/Dashboard/RefereeDashboard";
import MatchDetail from "./pages/MatchDetail";
export default function App() {
  return (
    <HelmetProvider>
      <Router>
        <TournamentProvider>
          <ScrollToTop />
          {/* Thêm ToastContainer ở đây */}
          <ToastContainer position="top-right" autoClose={3000} />
          <Routes>
            {/* Public/Common routes */}
            <Route element={<UserLayout />}>
              <Route index path="/homepage" element={<Homepage />} />
              <Route path="/search" element={<SearchResults />} />
              <Route path="/tournaments/:tournamentId" element={<PublicTournament />} />
              <Route path="/tournaments/:tournamentId/matches" element={<MatchResultsPage />} />
              <Route path="/tournaments/:tournamentId/results" element={<TournamentMatchResultsPage />} />
              <Route path="/tournaments/:tournamentId/feedback" element={<TournamentFeedbackPage />} />
              <Route path="/quick-matches" element={<QuickResultsPage />} />
              <Route path="/tournaments" element={<ListTournaments />} />
              <Route element={<ProtectedRoute roles={["PLAYER", "ADMIN", "TOURNAMENT_LEADER", "REFEREE"]} />}>
                <Route path="/user-profile" element={<UserProfile />} />
                <Route path="/notifications" element={<NotificationCenter />} />
                <Route path="/ban-detail" element={<BanDetailPage />} />
              </Route>
              <Route path="/test-page" element={<TestPage />} />
              <Route path="/team-finder-demo" element={<TeamFinderDemo />} />
              <Route path="/test-modal" element={<TestModal />} />
              <Route path="/test-payment" element={<TestPayment />} />
              <Route path="/vnpay-return" element={<VnpayReturn />} />
              <Route path="/payos-return" element={<PayOSReturn />} />
              {/* Legacy route - redirect to new route if needed */}
              <Route path="/matchResults" element={<TournamentMatchResultsPage />} />
            </Route>


            {/* Dashboard Layout */}
            <Route element={<AppLayout />}>
              {/* Default redirect based on role */}
              <Route index element={<RoleBasedRedirect />} />

              {/* Protected Admin Dashboard */}
              <Route element={<ProtectedRoute roles={["ADMIN"]} />}>
                <Route path="/admin-dashboard" element={<AdminDashboard />} />
                {/*// <Route path="/admin/approval-pending" element={<ListPendingApproval />} />*/}
                <Route path="/admin/management-user" element={<AdminUserManagement />} />
                <Route path="/admin/management-support" element={<AdminManageReport />} />
                {/*<Route index path="/approval-pending" element={<ListPendingApproval />} />*/}
                <Route path="/management-user" element={<AdminUserManagement />} />
                <Route path="/admin/management-transaction" element={<AdminManageTransaction />} />
                <Route path="/admin/management-payout" element={<AdminManagePayout />} />
                <Route path="/admin/management-refund" element={<AdminManageRefund />} />
              </Route>

              {/* Protected Tournament Leader Dashboard */}
              <Route element={<ProtectedRoute roles={["TOURNAMENT_LEADER"]} />}>
                <Route path="/season-management" element={<SeasonManagement />} />
                <Route path="/tournament-dashboard" element={<TournamentDashboard />} />
                <Route path="/tournament-leader/reports" element={<TournamentLeaderReportsPage />} />
              </Route>

              {/* Protected Tournament Management */}
              <Route element={<ProtectedRoute roles={["TOURNAMENT_LEADER"]} />}>
                <Route path="/tournament" element={<TournamentManagement />} />
                <Route path="/tournament/create-tournament" element={<CreateTournament />} />
                <Route path="/tournament/:id/detail" element={<TournamentManagement />} />
                <Route path="/tournament/:id/edit" element={<TournamentManagement />} />
                <Route path="/tournament/:id/clone" element={<TournamentManagement />} />
              </Route>

              {/* Protected Referee Pages */}
              <Route element={<ProtectedRoute roles={["REFEREE"]} />}>
                <Route path="/referee/dashboard" element={<RefereeDashboard />} />
                <Route path="/referee/work" element={<RefereeWork />} />
                <Route path="/referee/check-in" element={<RefereeCheckInPage />} />
                <Route path="/referee/match/:matchId" element={<MatchDetail />} />
              </Route>

              {/* Protected Admin & User Pages */}
              <Route element={<ProtectedRoute roles={["ADMIN", "PLAYER", "TOURNAMENT_LEADER", "REFEREE"]} />}>
                <Route path="/profile" element={<UserProfiles />} />
                <Route path="/line-chart" element={<BracketTab />} />
              </Route>
            </Route>
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/set-password" element={<SetPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            {/* Auth Layout - Chỉ cho phép user chưa đăng nhập */}
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
            </Route>

            {/* Error Pages */}
            <Route path="/403" element={<Forbidden />} />

            {/* Fallback Route */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </TournamentProvider>
      </Router>
    </HelmetProvider>
  );
}
