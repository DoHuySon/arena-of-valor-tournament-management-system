// @/features/tournamentLeader/utils/tournamentFormValidate

/**
 * Kiểm tra chuỗi không rỗng, không chỉ khoảng trắng
 */
export const validateFormText = (value: string | undefined | null, fieldName: string): true | string => {
    if (!value || typeof value !== 'string') return `${fieldName} là bắt buộc`;
    if (value.trim().length === 0) return `${fieldName} không được để trống`;
    return true;
};

/**
 * Kiểm tra ngày không được trong quá khứ
 */
export const validateFormFutureDate = (value: string, fieldName: string): true | string => {
    if (!value) return `${fieldName} là bắt buộc`;
    const selected = new Date(value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (selected < today) return `${fieldName} không được chọn trong quá khứ`;
    return true;
};

/**
 * Kiểm tra ngày thứ hai phải sau ngày thứ nhất
 */
export const validateFormDateAfter = (
    value: string,
    afterDate: string | null | undefined,
    fieldName: string,
    afterFieldName: string
): true | string => {
    if (!value) return `${fieldName} là bắt buộc`;
    if (!afterDate) return true;
    if (new Date(value) <= new Date(afterDate)) {
        return `${fieldName} phải sau ${afterFieldName}`;
    }
    return true;
};