import { LocalizedText } from "#shared/i18n/LocalizedText.tsx";
import { useTranslation } from "#shared/i18n/useTranslation.ts";
// DrillholeSelector.tsx

import { useEffect, useMemo, useState } from "react";

import {
  ambiguousHoleIds,
  buildHoleOptions,
  campaignNames,
  filterHoleOptions,
  holeFilterSummary,
  holeTypeNames,
  projectsWithHoles,
  usableFilter,
} from "#shared/utils/holeOptions.ts";

import type { Project, Drillhole } from "#shared/types/common.types.ts";

import { FilterSelect } from "./FilterSelect";
import { HoleCombobox } from "./HoleCombobox";

type Props = {
  projects: Project[];
  selectedHoleKey: string;
  isProjectsLoading: boolean;
  isEditing: boolean;
  projectsError?: string | null;

  onChangeHole: (value: string) => void;
  onApplyHole: (project: Project, hole: Drillhole) => void;
  onReloadProjects: () => void;
};

export function DrillholeSelector({
  projects,
  selectedHoleKey,
  isProjectsLoading,
  isEditing,
  projectsError,
  onChangeHole,
  onApplyHole,
  onReloadProjects,
}: Props) {
  const { t } = useTranslation();
  const [projectFilter, setProjectFilter] = useState("");
  const [campaignFilter, setCampaignFilter] = useState("");
  const [holeTypeFilter, setHoleTypeFilter] = useState("");

  const allOptions = useMemo(() => buildHoleOptions(projects), [projects]);

  const projectChoices = useMemo(
    () => projectsWithHoles(allOptions),
    [allOptions],
  );

  /*
   * The three filters cascade: the project decides which campaigns
   * exist, and the campaign decides which hole types do. Each list is
   * built from what the ones above it leave, so picking a project
   * never leaves a campaign or a type in the box that matches none of
   * its holes.
   */
  const withinProject = useMemo(
    () => filterHoleOptions(allOptions, { projectId: projectFilter }),
    [allOptions, projectFilter],
  );

  const campaignChoices = useMemo(
    () => campaignNames(withinProject),
    [withinProject],
  );

  const campaign = usableFilter(campaignFilter, campaignChoices);

  const withinCampaign = useMemo(
    () => filterHoleOptions(withinProject, { campaign }),
    [withinProject, campaign],
  );

  const typeChoices = useMemo(
    () => holeTypeNames(withinCampaign),
    [withinCampaign],
  );

  const holeType = usableFilter(holeTypeFilter, typeChoices);

  const holeOptions = useMemo(
    () => filterHoleOptions(withinCampaign, { holeTypeName: holeType }),
    [withinCampaign, holeType],
  );

  /*
   * Only the holes still on the list can be shown without a project
   * beside them; two projects sharing a hole id would otherwise put
   * two identical rows in front of the user.
   */
  const ambiguous = useMemo(() => ambiguousHoleIds(holeOptions), [holeOptions]);

  /*
   * A pending hole that the new filters exclude is dropped rather than
   * left invisibly selected - Apply would otherwise act on a hole the
   * user can no longer see.
   */
  const isPendingVisible =
    !selectedHoleKey ||
    holeOptions.some((option) => option.key === selectedHoleKey);

  useEffect(() => {
    if (!isPendingVisible) onChangeHole("");
    // onChangeHole is stable in practice; re-running on it would fight
    // the parent's own state updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPendingVisible]);

  /*
   * A campaign or type the filters above have made impossible is
   * cleared, so the box shows "All" rather than a value that is no
   * longer being applied.
   */
  useEffect(() => {
    if (campaignFilter && campaignFilter !== campaign) setCampaignFilter("");
  }, [campaign, campaignFilter]);

  useEffect(() => {
    if (holeTypeFilter && holeTypeFilter !== holeType) setHoleTypeFilter("");
  }, [holeType, holeTypeFilter]);

  const selectedHoleOption = holeOptions.find(
    (option) => option.key === selectedHoleKey,
  );

  /** How many holes the filters leave, shown only once one is set. */
  const filterSummary =
    isEditing || isProjectsLoading || (!projectFilter && !holeTypeFilter)
      ? null
      : holeFilterSummary(holeOptions.length);

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-end gap-3">
        {/*
          Project and hole type narrow the list before the user starts
          typing. With a project chosen the hole id stands on its own,
          which is why the dropdown no longer repeats it.
        */}
        <FilterSelect
          label={t("sheet.project")}
          value={projectFilter}
          onChange={setProjectFilter}
          disabled={isEditing || isProjectsLoading}
          anyLabel="All projects"
          options={projectChoices.map((project) => ({
            value: project.projectId,
            label: project.projectId,
          }))}
        />

        <FilterSelect
          label={t("ui.campaign")}
          value={campaign}
          onChange={setCampaignFilter}
          disabled={isEditing || isProjectsLoading || campaignChoices.length === 0}
          anyLabel="All campaigns"
          options={campaignChoices.map((name) => ({
            value: name,
            label: name,
          }))}
        />

        <FilterSelect
          label={t("ui.holeType")}
          value={holeType}
          onChange={setHoleTypeFilter}
          disabled={isEditing || isProjectsLoading || typeChoices.length === 0}
          anyLabel="All types"
          options={typeChoices.map((name) => ({ value: name, label: name }))}
        />

        <div className="min-w-[280px] flex-1">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            <LocalizedText messageKey="ui.holes" /></label>

          <HoleCombobox
            options={holeOptions}
            ambiguousHoleIds={ambiguous}
            selectedKey={selectedHoleKey}
            onChange={onChangeHole}
            disabled={isEditing || isProjectsLoading}
            isLoading={isProjectsLoading}
          />
        </div>

        <button
          onClick={() => {
            if (!selectedHoleOption) return;

            onApplyHole(selectedHoleOption.project, selectedHoleOption.hole);
          }}
          disabled={!selectedHoleOption || isEditing || isProjectsLoading}
          className="
            h-10 cursor-pointer rounded-lg bg-slate-900 px-4 text-sm
            font-semibold text-white shadow-sm
            hover:bg-slate-800
            disabled:cursor-not-allowed disabled:opacity-50
          "
        >
          <LocalizedText messageKey="ui.applyHole" /></button>

        {projectsError && (
          <button
            onClick={onReloadProjects}
            disabled={isEditing}
            className="
              h-10 cursor-pointer rounded-lg bg-red-600 px-4 text-sm
              font-semibold text-white shadow-sm
              hover:bg-red-700
              disabled:cursor-not-allowed disabled:opacity-50
            "
          >
            <LocalizedText messageKey="ui.retry" /></button>
        )}
      </div>

      {/*
        Messages live under the controls, not inside the Holes column.
        Inside it they changed that column's height, and because the row
        is bottom-aligned the filters and the Apply button slid out of
        line with the input the moment a filter was set.
      */}
      {(isEditing || filterSummary || projectsError) && (
        <div className="mt-2 space-y-1">
          {isEditing && (
            <p className="text-xs font-medium text-amber-600">
              <LocalizedText messageKey="ui.saveOrCancelEditingBeforeSelectingAnother" /></p>
          )}

          {filterSummary && (
            <p className="text-xs text-slate-500">{filterSummary}</p>
          )}

          {projectsError && (
            <p className="text-xs font-medium text-red-600">{projectsError}</p>
          )}
        </div>
      )}
    </div>
  );
}
