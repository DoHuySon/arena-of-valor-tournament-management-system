import { useCallback, useState } from "react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext";
import { useCloseOtherDropdown } from "../../features/common/hooks/useCloseOtherDropdown";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const closeDropdown = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleDropdown = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  useCloseOtherDropdown(isOpen, closeDropdown);

  function handleLogout() {
    logout();
    closeDropdown();
    navigate("/signin");
  }

  // Check if user is admin, referee, or tournament leader
  const isManagementRole = user?.role === 'ADMIN' || 
                           user?.role === 'REFEREE' || 
                           user?.role === 'TOURNAMENT_LEADER';

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dropdown-toggle dark:text-gray-400 w-full"
      >
        <span className="mr-3 overflow-hidden rounded-full h-11 w-11 flex-shrink-0">
          <img
            src={user?.avatar_url || "/images/user/owner.jpg"}
            alt={user?.name || "User"}
            className="w-full h-full object-cover"
          />
        </span>

        <span className="block mr-1 font-medium text-theme-sm truncate">
          {user?.name || "Guest"}
        </span>
        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ml-auto flex-shrink-0 ${
            isOpen ? "rotate-180" : ""
          }`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark"
      >
        <div>
          <span className="block font-medium text-gray-700 text-theme-sm dark:text-gray-400">
            {user?.name || "Guest User"}
          </span>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400">
            {user?.email || "guest@example.com"}
          </span>
        </div>

        {isManagementRole ? (
          // Menu for admin, referee, and tournament leader
          <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
            <li>
              <DropdownItem
                onItemClick={closeDropdown}
                tag="a"
                to={user?.role === 'ADMIN' ? '/admin' : user?.role === 'REFEREE' ? '/referee' : '/tournament-leader'}
                className="flex items-center gap-3 px-3 py-2.5 font-medium text-gray-800 rounded-lg group text-theme-sm transition-all duration-200 hover:bg-purple-50 hover:text-purple-600 active:bg-purple-100 dark:text-gray-300 dark:hover:bg-purple-900/20 dark:hover:text-purple-400 dark:active:bg-purple-900/30 border border-transparent hover:border-purple-200 dark:hover:border-purple-800"
              >
                <svg
                  className="fill-gray-600 group-hover:fill-purple-600 dark:fill-gray-400 dark:group-hover:fill-purple-400 transition-colors"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M3.17157 5.17157C2 6.34315 2 8.22876 2 12C2 15.7712 2 17.6569 3.17157 18.8284C4.34315 20 6.22876 20 10 20H14C17.7712 20 19.6569 20 20.8284 18.8284C22 17.6569 22 15.7712 22 12C22 8.22876 22 6.34315 20.8284 5.17157C19.6569 4 17.7712 4 14 4H10C6.22876 4 4.34315 4 3.17157 5.17157ZM8.25 8C8.25 7.58579 8.58579 7.25 9 7.25H15C15.4142 7.25 15.75 7.58579 15.75 8C15.75 8.41421 15.4142 8.75 15 8.75H9C8.58579 8.75 8.25 8.41421 8.25 8ZM9.25 12C9.25 11.5858 9.58579 11.25 10 11.25H14C14.4142 11.25 14.75 11.5858 14.75 12C14.75 12.4142 14.4142 12.75 14 12.75H10C9.58579 12.75 9.25 12.4142 9.25 12ZM11.25 16C11.25 15.5858 11.5858 15.25 12 15.25H15C15.4142 15.25 15.75 15.5858 15.75 16C15.75 16.4142 15.4142 16.75 15 16.75H12C11.5858 16.75 11.25 16.4142 11.25 16Z"
                    fill=""
                  />
                </svg>
                Quản lý
              </DropdownItem>
            </li>
          </ul>
        ) : (
          // Menu for normal users
          <ul className="flex flex-col gap-1 pt-4 pb-3 border-b border-gray-200 dark:border-gray-800">
            <li>
              <DropdownItem
                onItemClick={closeDropdown}
                tag="a"
                to="/user-profile?tab=personal"
                className="flex items-center gap-3 px-3 py-2.5 font-medium text-gray-800 rounded-lg group text-theme-sm transition-all duration-200 hover:bg-blue-50 hover:text-blue-600 active:bg-blue-100 dark:text-gray-300 dark:hover:bg-blue-900/20 dark:hover:text-blue-400 dark:active:bg-blue-900/30 border border-transparent hover:border-blue-200 dark:hover:border-blue-800"
              >
                <svg
                  className="fill-gray-600 group-hover:fill-blue-600 dark:fill-gray-400 dark:group-hover:fill-blue-400 transition-colors"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M12 3.5C7.30558 3.5 3.5 7.30558 3.5 12C3.5 14.1526 4.3002 16.1184 5.61936 17.616C6.17279 15.3096 8.24852 13.5955 10.7246 13.5955H13.2746C15.7509 13.5955 17.8268 15.31 18.38 17.6167C19.6996 16.119 20.5 14.153 20.5 12C20.5 7.30558 16.6944 3.5 12 3.5ZM17.0246 18.8566V18.8455C17.0246 16.7744 15.3457 15.0955 13.2746 15.0955H10.7246C8.65354 15.0955 6.97461 16.7744 6.97461 18.8455V18.856C8.38223 19.8895 10.1198 20.5 12 20.5C13.8798 20.5 15.6171 19.8898 17.0246 18.8566ZM2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12ZM11.9991 7.25C10.8847 7.25 9.98126 8.15342 9.98126 9.26784C9.98126 10.3823 10.8847 11.2857 11.9991 11.2857C13.1135 11.2857 14.0169 10.3823 14.0169 9.26784C14.0169 8.15342 13.1135 7.25 11.9991 7.25ZM8.48126 9.26784C8.48126 7.32499 10.0563 5.75 11.9991 5.75C13.9419 5.75 15.5169 7.32499 15.5169 9.26784C15.5169 11.2107 13.9419 12.7857 11.9991 12.7857C10.0563 12.7857 8.48126 11.2107 8.48126 9.26784Z"
                    fill=""
                  />
                </svg>
                Tài khoản
              </DropdownItem>
            </li>
            <li>
              <DropdownItem
                onItemClick={closeDropdown}
                tag="a"
                to="/change-password"
                className="flex items-center gap-3 px-3 py-2.5 font-medium text-gray-800 rounded-lg group text-theme-sm transition-all duration-200 hover:bg-orange-50 hover:text-orange-600 active:bg-orange-100 dark:text-gray-300 dark:hover:bg-orange-900/20 dark:hover:text-orange-400 dark:active:bg-orange-900/30 border border-transparent hover:border-orange-200 dark:hover:border-orange-800"
              >
                <svg
                  className="fill-gray-600 group-hover:fill-orange-600 dark:fill-gray-400 dark:group-hover:fill-orange-400 transition-colors"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d="M7.25 8C7.25 5.37665 9.37665 3.25 12 3.25C14.6234 3.25 16.75 5.37665 16.75 8V10.0546C17.8648 10.1379 18.5907 10.348 19.1213 10.8787C20 11.7574 20 13.1716 20 16C20 18.8284 20 20.2426 19.1213 21.1213C18.2426 22 16.8284 22 14 22H10C7.17157 22 5.75736 22 4.87868 21.1213C4 20.2426 4 18.8284 4 16C4 13.1716 4 11.7574 4.87868 10.8787C5.40931 10.348 6.13525 10.1379 7.25 10.0546V8ZM8.75 8V10.0036C9.14634 10 9.56078 10 10 10H14C14.4392 10 14.8537 10 15.25 10.0036V8C15.25 6.20507 13.7949 4.75 12 4.75C10.2051 4.75 8.75 6.20507 8.75 8ZM12 13.25C12.4142 13.25 12.75 13.5858 12.75 14V18C12.75 18.4142 12.4142 18.75 12 18.75C11.5858 18.75 11.25 18.4142 11.25 18V14C11.25 13.5858 11.5858 13.25 12 13.25Z"
                    fill=""
                  />
                </svg>
                Đổi mật khẩu
              </DropdownItem>
            </li>
          </ul>
        )}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2.5 mt-3 font-medium text-gray-800 rounded-lg group text-theme-sm transition-all duration-200 hover:bg-red-50 hover:text-red-600 active:bg-red-100 dark:text-gray-300 dark:hover:bg-red-900/20 dark:hover:text-red-400 dark:active:bg-red-900/30 w-full text-left border border-transparent hover:border-red-200 dark:hover:border-red-800"
        >
          <svg
            className="fill-gray-600 group-hover:fill-red-600 dark:fill-gray-400 dark:group-hover:fill-red-400 transition-colors"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 18.9149 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
              fill=""
            />
          </svg>
          Thoát
        </button>
      </Dropdown>
    </div>
  );
}
