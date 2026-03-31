import { useCallback, useMemo } from 'react';
import { useBracket } from '../contexts/BracketContext';
import { bracketApiService } from '../services';
import { useSchedule } from '../contexts';

export const usePhaseControl = () => {
    const {
        phase,
        errors,
        tree,
        tournamentId,
        isBracketPublished,
        isSchedulePublished,
        currentVersionId,
        bracketId,
        reloadMetadata,
        hasUnsavedChanges,
    } = useBracket();
    const { schedulePhase, isScheduleDirty, publishCurrentSchedule, scheduleValidation } = useSchedule();

    // kiểm tra quyền lock bracket
    const canLockBracket = useMemo(() => {
        // chỉ lock khi đang chỉnh nhánh, không có lỗi, đã lưu (không dirty)
        return phase === 'EDITING_BRACKET' && errors.length === 0 && tree !== null && !hasUnsavedChanges;
    }, [phase, errors, tree, hasUnsavedChanges]);

    // kiểm tra quyền publish bracket
    const canPublishBracket = useMemo(() => {
        // 2 trường hợp:
        // 1. đang ở phase editing bracket và không có errors, đã lưu (không dirty)
        // 2. đang ở phase editing schedule và bracket chưa được publish
        if (phase === 'EDITING_BRACKET')
            return errors.length === 0 && tree !== null && currentVersionId !== null && !hasUnsavedChanges;
        else if (phase === 'EDITING_SCHEDULE')
            return !isBracketPublished && currentVersionId !== null;
        else if (phase === 'LOCKED')
            return false;
        return false;
    }, [phase, errors, tree, isBracketPublished, currentVersionId, hasUnsavedChanges]);

    // kiểm tra quyền publish schedule
    const canPublishSchedule = useMemo(() => {
        // Điều kiện cơ bản
        if (phase !== 'EDITING_SCHEDULE') return false;
        if (errors.length > 0) return false;
        if (schedulePhase !== 'editing') return false;
        if (isScheduleDirty) return false;

        // Bracket phải đã được publish
        if (!isBracketPublished) return false;

        // Schedule chưa được publish
        if (isSchedulePublished) return false;

        // Không có validation errors trong schedule (chỉ check error, không check warning)
        const hasScheduleErrors = Array.from(scheduleValidation.values()).some(
            result => result?.error !== undefined
        );
        if (hasScheduleErrors) return false;

        // Warning được phép, không block publish
        return true;
    }, [phase, errors, schedulePhase, isScheduleDirty, isBracketPublished, isSchedulePublished, scheduleValidation]);

    // hàm lock bracket
    const lockBracket = useCallback(async () => {
        if (!canLockBracket || !tree || !bracketId) return;

        try {
            // gọi API
            await bracketApiService.lockBracket(tournamentId ?? undefined, bracketId);

            // Reload metadata để sync với backend
            await reloadMetadata();

            console.log('Bracket locked successfully');
        } catch (error) {
            console.error('Failed to lock bracket:', error);
            throw error;
        }
    }, [canLockBracket, tree, bracketId, tournamentId, reloadMetadata]);

    // hàm publish bracket
    const publishBracket = useCallback(async () => {
        if (!canPublishBracket || !currentVersionId) return;

        try {
            // Call API với bracketVersionId
            await bracketApiService.publishBracket(tournamentId ?? undefined, currentVersionId);

            // Reload metadata để sync với backend
            await reloadMetadata();

            console.log('Bracket published successfully');
        } catch (error) {
            console.error('Failed to publish bracket:', error);
            throw error;
        }
    }, [canPublishBracket, currentVersionId, tournamentId, reloadMetadata]);

    // hàm publish schedule
    const publishSchedule = useCallback(async () => {
        if (!canPublishSchedule) return;

        try {
            await publishCurrentSchedule();

            // Reload metadata để sync với backend (bao gồm phase, isSchedulePublished, etc.)
            await reloadMetadata();

            console.log('Schedule published successfully');
        } catch (error) {
            console.error('Failed to publish schedule:', error);
            throw error;
        }
    }, [canPublishSchedule, publishCurrentSchedule, reloadMetadata]);

    // hàm publish cả bracket và schedule
    const publishBracketAndSchedule = useCallback(async () => {
        if (!canPublishBracket || !currentVersionId) return;

        try {
            // Publish bracket trước
            await bracketApiService.publishBracket(tournamentId ?? undefined, currentVersionId);

            // Sau đó publish schedule
            await publishCurrentSchedule();

            // Reload metadata để sync với backend (bao gồm phase, isBracketPublished, isSchedulePublished, etc.)
            await reloadMetadata();

            console.log('Bracket and schedule published successfully');
        } catch (error) {
            console.error('Failed to publish bracket and schedule:', error);
            throw error;
        }
    }, [canPublishBracket, currentVersionId, tournamentId, publishCurrentSchedule, reloadMetadata]);

    // Kiểm tra quyền publish cả bracket và schedule
    const canPublishBracketAndSchedule = useMemo(() => {
        return (
            phase === 'EDITING_SCHEDULE' &&
            !isBracketPublished &&
            canPublishBracket &&
            canPublishSchedule &&
            Array.from(scheduleValidation.values()).every(result => result?.error === undefined && result?.warning === undefined)
        );
    }, [phase, isBracketPublished, canPublishBracket, canPublishSchedule, scheduleValidation]);

    return {
        // phase hiện tại
        phase,

        // quyền lock và publish bracket
        canLockBracket,
        canPublishBracket,

        // các hàm actions
        lockBracket,
        publishBracket,
        publishSchedule,
        publishBracketAndSchedule,
        canPublishBracketAndSchedule,

        // status của phase
        //isEditingBracket: phase === 'EDITING_BRACKET',
        isBracketPublished,
        isSchedulePublished,
        canPublishSchedule,
    };
};