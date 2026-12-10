import { LocalizedText } from "../../i18n/LocalizedText";
export function Topbar() {
  return (
    <header className="sticky top-0 z-10 flex h-16 items-center gap-4 border-b border-slate-200 bg-white px-6">
      <h1 className="text-lg font-bold text-slate-900">
        <LocalizedText messageKey="ui.hydrogeologistReportBuilder" /></h1>
    </header>
  );
}
