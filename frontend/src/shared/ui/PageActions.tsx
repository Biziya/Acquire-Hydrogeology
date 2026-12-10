import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
type Props = {
  canEdit: boolean;
  isEditing: boolean;
  isSaving: boolean;
  /** False when validation blocks the save. Defaults to true. */
  canSave?: boolean;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  onPrint?: () => void;
};

/**
 * The Edit / Cancel / Save cluster shared by the sheet pages, so the
 * disabled-while-saving behaviour is defined once.
 */
export function PageActions({
  canEdit,
  isEditing,
  isSaving,
  canSave = true,
  onEdit,
  onCancel,
  onSave,
  onPrint,
}: Props) {
  return (
    <div className="flex flex-wrap gap-2">
      {canEdit && (
        <button
          onClick={onEdit}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-slate-800"
        >
          <LocalizedText messageKey="action.edit" /></button>
      )}

      {onPrint && !isEditing && (
        <button
          onClick={onPrint}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <LocalizedText messageKey="action.print" /></button>
      )}

      {isEditing && (
        <>
          <button
            onClick={onCancel}
            disabled={isSaving}
            className="
              rounded-lg bg-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm
              hover:bg-slate-300
              disabled:cursor-not-allowed disabled:opacity-60
            "
          >
            <LocalizedText messageKey="action.cancel" /></button>

          <button
            onClick={onSave}
            disabled={isSaving || !canSave}
            className="
              rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm
              hover:bg-green-700
              disabled:cursor-not-allowed disabled:bg-slate-300
            "
          >
            {isSaving ? <LocalizedText messageKey="dynamic.saveProgress" /> : <LocalizedText messageKey="dynamic.save" />}
          </button>
        </>
      )}
    </div>
  );
}
