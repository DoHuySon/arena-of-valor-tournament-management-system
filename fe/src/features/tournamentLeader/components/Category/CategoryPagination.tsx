import React from "react";

interface CategoryPaginationProps {
    currentPage: number;
    totalPages: number;
    onPageChange: (page: number) => void;
    size?: 'sm' | 'md';
}

const CategoryPagination: React.FC<CategoryPaginationProps> = ({
    currentPage,
    totalPages,
    onPageChange,
    size = 'sm'
}) => {
    if (totalPages <= 1) return null;

    const maxVisible = size === 'sm' ? 3 : 5;
    const pageNumbers: (number | string)[] = [];

    if (totalPages <= maxVisible) {
        // Hiển thị tất cả nếu ít hơn hoặc bằng maxVisible
        for (let i = 1; i <= totalPages; i++) {
            pageNumbers.push(i);
        }
    } else {
        // Luôn hiển thị trang đầu
        pageNumbers.push(1);

        if (currentPage > 3) {
            pageNumbers.push('...');
        }

        // Hiển thị các trang xung quanh trang hiện tại
        const start = Math.max(2, currentPage - 1);
        const end = Math.min(totalPages - 1, currentPage + 1);

        for (let i = start; i <= end; i++) {
            if (!pageNumbers.includes(i)) {
                pageNumbers.push(i);
            }
        }

        if (currentPage < totalPages - 2) {
            pageNumbers.push('...');
        }

        // Luôn hiển thị trang cuối
        if (!pageNumbers.includes(totalPages)) {
            pageNumbers.push(totalPages);
        }
    }

    const isSmall = size === 'sm';
    const containerClass = isSmall 
        ? "flex items-center justify-end gap-2 mt-2 pt-2 border-t border-gray-200"
        : "flex items-center justify-end gap-2 mt-6 pt-4 border-t border-gray-300";
    const textClass = isSmall ? "text-[9px] text-gray-500 mr-1" : "text-sm text-gray-600 mr-2";
    const buttonClass = isSmall ? "px-2 py-1 text-[10px]" : "px-3 py-1.5 text-sm";
    const pageButtonSize = isSmall ? "w-6 h-6 text-[10px]" : "w-8 h-8 text-sm";

    return (
        <div className={containerClass}>
            <span className={textClass}>
                Trang {currentPage}/{totalPages}
            </span>

            <button
                onClick={() => onPageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className={`${buttonClass} font-medium rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
            >
                ‹ Trước
            </button>

            <div className="flex items-center gap-1">
                {pageNumbers.map((page, index) => {
                    if (page === '...') {
                        return (
                            <span key={`ellipsis-${index}`} className={`px-1 ${isSmall ? 'text-[10px]' : 'text-sm'} text-gray-400`}>
                                ...
                            </span>
                        );
                    }

                    return (
                        <button
                            key={page}
                            onClick={() => onPageChange(page as number)}
                            className={`${pageButtonSize} font-medium rounded transition-colors ${
                                currentPage === page
                                    ? 'bg-indigo-600 text-white'
                                    : `border border-gray-300 ${isSmall ? 'hover:bg-gray-50' : 'hover:bg-white'}`
                            }`}
                        >
                            {page}
                        </button>
                    );
                })}
            </div>

            <button
                onClick={() => onPageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className={`${buttonClass} font-medium rounded border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors`}
            >
                Sau ›
            </button>
        </div>
    );
};

export default CategoryPagination;
