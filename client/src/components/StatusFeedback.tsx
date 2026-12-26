import { AlertCircle, CheckCircle2 } from 'lucide-react';
import React from 'react';

interface StatusFeedbackProps {
  type: 'error' | 'success';
  message: string;
  onDismiss?: () => void;
}

export const StatusFeedback: React.FC<StatusFeedbackProps> = ({
  type,
  message,
  onDismiss,
}) => {
  const isError = type === 'error';
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
        )}
        <span className="leading-snug">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="text-xs font-medium underline underline-offset-2 shrink-0 cursor-pointer"
        >
          Tutup
        </button>
      )}
    </div>
  );
};
