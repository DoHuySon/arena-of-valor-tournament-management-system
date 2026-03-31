import { Link } from "react-router-dom";

const UnAuthButton = () => {
    return (
        <div className="flex items-center gap-3">
            {/* Nút Đăng nhập */}
            <Link to="/login">
                <button className="btn-outline-theme px-4 py-2 text-sm font-medium">
                    Đăng nhập
                </button>
            </Link>

            {/* Nút Đăng ký */}
            <Link to="/register">
                <button className="btn-primary-theme px-4 py-2 text-sm font-medium">
                    Đăng ký
                </button>
            </Link>
        </div>
    );
};

export default UnAuthButton;
