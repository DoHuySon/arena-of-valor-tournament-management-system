import { BsX } from 'react-icons/bs';

interface MemberCardProps {
    id?: string;
    name?: string;
    avatar?: string;
    role: 'leader' | 'official' | 'reserve' | 'empty';
    onRemove?: (id: string) => void;
}

export default function MemberCard({ id = '', name, avatar, role, onRemove }: MemberCardProps) {
    // Badge text và màu sắc dựa theo role
    const getBadgeStyle = () => {
        switch (role) {
            case 'leader':
                return { text: 'Trưởng nhóm', bgColor: 'bg-emerald-500', textColor: 'text-emerald-50' };
            case 'official':
                return { text: 'Chính thức', bgColor: 'bg-yellow-500/80', textColor: 'text-yellow-50' };
            case 'reserve':
                return { text: 'Dự bị', bgColor: 'bg-purple-500/70', textColor: 'text-purple-50' };
            default:
                return { text: 'Trống', bgColor: 'bg-gray-500/30', textColor: 'text-gray-400' };
        }
    };

    const { text, bgColor, textColor } = getBadgeStyle();

    // Card cho trường hợp trống
    if (role === 'empty') {
        return (
            <div className="p-4 border border-dashed border-theme rounded-theme bg-brand-surface-soft hover:bg-brand-surface transition-all xl:min-h-[160px] xl:flex xl:flex-col xl:items-center xl:justify-center">
                {/* Layout cho desktop */}
                <div className="hidden xl:flex xl:flex-col xl:items-center xl:justify-center xl:w-full">
                    <div className="w-16 h-16 rounded-full bg-brand-surface flex items-center justify-center mb-3">
                        <span className="text-brand-text-muted text-2xl">+</span>
                    </div>
                    <p className="text-brand-text-muted text-sm">Vị trí {text.toLowerCase()}</p>
                </div>

                {/* Layout cho tablet/mobile */}
                <div className="flex items-center xl:hidden">
                    <div className="w-12 h-12 rounded-full bg-brand-surface flex items-center justify-center">
                        <span className="text-brand-text-muted text-xl">+</span>
                    </div>
                    <p className="text-brand-text-muted text-sm ml-3">Vị trí {text.toLowerCase()}</p>
                </div>
            </div>
        );
    }

    return (
        <div className={`relative p-4 border ${role === 'leader' ? 'border-success-500/30' : role === 'official' ? 'border-warning-500/20' : 'border-theme'} 
            rounded-theme bg-brand-surface-soft backdrop-blur-sm transition-all hover:bg-brand-surface h-full xl:min-h-[160px]`}
        >
            {/* Layout cho desktop */}
            <div className="hidden xl:flex xl:flex-col xl:items-center">
                {/* Badge hiển thị vai trò - desktop */}
                <span className={`absolute top-3 left-3 text-xs font-medium ${textColor} px-2 py-0.5 rounded-theme ${bgColor}`}>
                    {text}
                </span>

                {/* Avatar - desktop */}
                <div className={`w-20 h-20 rounded-full ${avatar ? '' : 'bg-brand-surface'} flex items-center justify-center mt-5 mb-3 ${role === 'leader' ? 'ring-2 ring-success-500' : role === 'official' ? 'ring-2 ring-warning-500/50' : 'ring-1 ring-theme'}`}>
                    {avatar ? (
                        <img
                            src={avatar}
                            alt={name || 'Member'}
                            className="w-full h-full rounded-full object-cover"
                        />
                    ) : (
                        <span className="text-brand-text-muted text-2xl">?</span>
                    )}
                </div>

                {/* Tên thành viên - desktop */}
                {name && (
                    <h5 className={`text-center font-medium text-sm ${role === 'leader' ? 'text-success-400' : role === 'official' ? 'text-brand-text-main' : 'text-brand-text-muted'}`}>
                        {name}
                    </h5>
                )}
            </div>

            {/* Layout cho tablet/mobile */}
            <div className="flex items-center xl:hidden">
                {/* Avatar - mobile */}
                <div className={`w-12 h-12 rounded-full ${avatar ? '' : 'bg-brand-surface'} flex items-center justify-center ${role === 'leader' ? 'ring-2 ring-success-500' : role === 'official' ? 'ring-2 ring-warning-500/50' : 'ring-1 ring-theme'}`}>
                    {avatar ? (
                        <img
                            src={avatar}
                            alt={name || 'Member'}
                            className="w-full h-full rounded-full object-cover"
                        />
                    ) : (
                        <span className="text-brand-text-muted text-lg">?</span>
                    )}
                </div>

                {/* Thông tin thành viên - mobile */}
                <div className="ml-3 flex-1">
                    {name && (
                        <h5 className={`font-medium text-sm ${role === 'leader' ? 'text-success-400' : role === 'official' ? 'text-brand-text-main' : 'text-brand-text-muted'}`}>
                            {name}
                        </h5>
                    )}
                    <span className={`inline-block text-xs font-medium ${textColor} px-1.5 py-0.5 mt-1 rounded-theme ${bgColor}`}>
                        {text}
                    </span>
                </div>
            </div>

            {/* Nút xóa - chung cho cả hai layout */}
            {onRemove && id && (
                <button
                    onClick={() => onRemove(id)}
                    className="absolute top-2 right-2 p-1 rounded-full hover:bg-brand-surface transition-colors"
                    title="Xóa khỏi team"
                    data-swapy-no-drag
                >
                    <BsX className="w-5 h-5 text-brand-text-muted hover:text-error-400" />
                </button>
            )}
        </div>
    );
}
