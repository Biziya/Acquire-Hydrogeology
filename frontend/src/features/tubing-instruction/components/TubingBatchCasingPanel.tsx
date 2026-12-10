import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";

interface Props {
  batchCasingLengths: number[];
  batchQuantities: Record<string, number>;
  batchTotal: number;
  disabled: boolean;
  onQuantityChange: (length: number, value: string) => void;
  onApply: () => void;
}

/** "How many casing joints of each length to add" row above the interval cards. */
export function TubingBatchCasingPanel({
  batchCasingLengths,
  batchQuantities,
  batchTotal,
  disabled,
  onQuantityChange,
  onApply,
}: Props) {
  return (
    <div className="mb-2 flex min-w-0 items-end gap-2 rounded-md border border-slate-200 bg-slate-50 px-2 py-2">
      <div className="shrink-0 pb-1">
        <div className="text-[11px] font-bold text-slate-900"><LocalizedText messageKey="sheet.casing" /></div>

        <div className="text-[9px] text-slate-500">Total: {batchTotal}</div>
      </div>

      <div className="flex min-w-0 flex-1 justify-center gap-1">
        {batchCasingLengths.map((length) => (
          <label
            key={length}
            className="flex w-12 shrink-0 flex-col items-center"
          >
            <span className="mb-0.5 text-[9px] font-semibold text-slate-600">
              {length.toFixed(2)}
            </span>

            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={batchQuantities[length.toString()] ?? 0}
              onChange={(event) =>
                onQuantityChange(length, event.target.value)
              }
              aria-label={`Casing quantity for ${length.toFixed(2)} metres`}
              className="
            h-7 w-12 rounded border border-sky-600
            bg-sky-500 px-1 text-center text-xs
            font-bold text-slate-950 outline-none
            focus:border-sky-800 focus:bg-sky-400
          "
            />
          </label>
        ))}
      </div>

      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={onApply}
          disabled={disabled}
          className="
        h-7 rounded bg-slate-900 px-2
        text-[10px] font-semibold text-white
        hover:bg-slate-800
        disabled:cursor-not-allowed
        disabled:bg-slate-300
      "
        >
          <LocalizedText messageKey="ui.apply" /></button>
      </div>
    </div>
  );
}
