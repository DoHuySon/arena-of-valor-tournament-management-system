import { ValidationResult } from '../types';
import { Schedule, ScheduleRuleConfig } from '../types/schedule.types';

const timeToMinutes = (time: string): number => {
    const [hours, minutes] = time.split(':').map((value) => Number(value) || 0);
    return hours * 60 + minutes;
};

const isDateBetween = (date: string, start: string, end: string) => {
    const current = new Date(date);
    const startDate = new Date(start);
    const endDate = new Date(end);
    return current >= startDate && current <= endDate;
};

const normalizeVenueKey = (value?: string | null) => value?.trim().toLowerCase() || '';

const buildVenueSlotKey = (schedule: Schedule) => {
    const locationKey = normalizeVenueKey(schedule.location);
    if (!locationKey || !schedule.date || !schedule.time) return null;
    return `${locationKey}|${schedule.date}|${schedule.time}`;
};

const toDateTime = (date: string, time: string) => {
    const isoString = `${date}T${time}`;
    const timestamp = Date.parse(isoString);
    if (Number.isNaN(timestamp)) return null;
    return timestamp;
};

export const validateScheduleAgainstRule = (
    schedule: Schedule,
    rule: ScheduleRuleConfig,
    context?: {
        occupancyBySlot: Map<string, number>;
        venueCapacityByName: Record<string, number>;
        scheduleLookup: Map<number, Schedule>;
        childrenByMatchId: Map<number, number[]>;
    }
): ValidationResult | null => {
    const result: ValidationResult = {};

    // Normalize: xử lý null/undefined thành empty string để check
    const date = schedule.date?.trim() || '';
    const time = schedule.time?.trim() || '';
    const location = schedule.location?.trim() || '';

    // ERROR: Match chưa có đầy đủ schedule (thiếu date/time/location)
    const missingFields: string[] = [];
    if (!date) {
        missingFields.push('ngày');
    }
    if (!time) {
        missingFields.push('giờ');
    }
    if (!location) {
        missingFields.push('địa điểm');
    }

    if (missingFields.length > 0) {
        result.error = `Thiếu thông tin: ${missingFields.join(', ')}`;
        // Nếu thiếu field bắt buộc, không cần check rule config nữa
        return result;
    }

    // WARNING: Check rule config violations (chỉ khi đã có đầy đủ field)
    if (!isDateBetween(date, rule.startDate, rule.endDate)) {
        result.warning = 'Ngày thi đấu nằm ngoài phạm vi cho phép';
    }

    if (rule.blackDays.includes(date)) {
        result.warning = result.warning
            ? `${result.warning}. Ngày thi đấu trùng ngày hạn chế`
            : 'Ngày thi đấu trùng ngày hạn chế';
    }

    const workStartMinutes = timeToMinutes(rule.workStart);
    const workEndMinutes = timeToMinutes(rule.workEnd);
    const timeMinutes = timeToMinutes(time);

    if (timeMinutes < workStartMinutes || timeMinutes > workEndMinutes) {
        result.warning = result.warning
            ? `${result.warning}. Giờ thi đấu nằm ngoài khung giờ làm việc`
            : 'Giờ thi đấu nằm ngoài khung giờ làm việc';
    }

    const isBlackHour = rule.blackHours.some((slot) => {
        const slotStart = timeToMinutes(slot.start);
        const slotEnd = timeToMinutes(slot.end);
        return timeMinutes >= slotStart && timeMinutes <= slotEnd;
    });

    if (isBlackHour) {
        result.warning = result.warning
            ? `${result.warning}. Giờ thi đấu trùng khung giờ hạn chế`
            : 'Giờ thi đấu trùng khung giờ hạn chế';
    }

    // WARNING: Check if match time is in the past (so sánh với thời gian hiện tại)
    const matchTimestamp = toDateTime(date, time);
    if (matchTimestamp !== null) {
        const now = Date.now();
        if (matchTimestamp < now) {
            result.warning = result.warning
                ? `${result.warning}. Thời gian trận đấu nằm trong quá khứ`
                : 'Thời gian trận đấu nằm trong quá khứ';
        }
    }

    if (context) {
        const slotKey = buildVenueSlotKey(schedule);
        const locationKey = normalizeVenueKey(schedule.location);
        if (slotKey && locationKey) {
            const capacity = context.venueCapacityByName[locationKey];
            if (capacity !== undefined && capacity >= 0) {
                const concurrentCount = context.occupancyBySlot.get(slotKey) ?? 0;
                if (concurrentCount > capacity) {
                    const message = `Sân ${schedule.location ?? ''} vượt quá ${capacity} trận đồng thời`;
                    result.warning = result.warning ? `${result.warning}. ${message}` : message;
                }
            }
        }

        const childIds = context.childrenByMatchId.get(schedule.matchId) || [];
        if (childIds.length > 0) {
            const parentTimestamp = toDateTime(date, time);
            if (parentTimestamp !== null) {
                const invalidChildren: number[] = [];
                childIds.forEach((childId) => {
                    const childSchedule = context.scheduleLookup.get(childId);
                    if (!childSchedule || !childSchedule.date || !childSchedule.time) {
                        return;
                    }
                    const childTimestamp = toDateTime(childSchedule.date, childSchedule.time);
                    if (childTimestamp === null) return;
                    if (parentTimestamp < childTimestamp) {
                        invalidChildren.push(childId);
                    }
                });

                if (invalidChildren.length > 0) {
                    const message =
                        invalidChildren.length === 1
                            ? `Trận này diễn ra trước trận con (${invalidChildren[0]})`
                            : `Trận này diễn ra trước các trận con (${invalidChildren.join(', ')})`;
                    result.error = result.error ? `${result.error}. ${message}` : message;
                    return result;
                }
            }
        }
    }

    // Nếu không có error và warning, return null (hợp lệ)
    if (!result.error && !result.warning) {
        return null;
    }

    return result;
};


