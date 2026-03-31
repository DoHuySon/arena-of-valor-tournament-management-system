import React from 'react';
import { Spinner } from '../../../../components/ui/loading/Spinner';

interface ControlButtonsProps {
  onCancel: () => void;
  onUpdate: (e: React.FormEvent) => void;
  updating: boolean;
  showSubmitType?: boolean;
  buttonText?: string;
  updatingText?: string;
}

export const ControlButtons: React.FC<ControlButtonsProps> = ({ 
  onCancel, 
  onUpdate, 
  updating,
  showSubmitType = false,
  buttonText = "Cập nhật",
  updatingText = "Đang cập nhật..."
}) => {
  return (
    <div className="flex justify-end gap-4 pt-4">
      <button
        type="button"
        onClick={onCancel}
        disabled={updating}
        className="px-4 py-2 border rounded-lg text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:border-gray-600 dark:hover:bg-gray-700"
      >
        Hủy
      </button>
      <button
        type={showSubmitType ? "submit" : "button"}
        onClick={showSubmitType ? undefined : onUpdate}
        disabled={updating}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center disabled:opacity-50"
      >
        {updating ? (
          <>
            <Spinner size="sm" />
            <span className="ml-2">{updatingText}</span>
          </>
        ) : (
          buttonText
        )}
      </button>
    </div>
  );
};