import { useEffect, useMemo, useState } from "react";

import { fetchInputReport } from "#features/input-report/api.ts";
import { fetchTubingInstruction } from "#features/tubing-instruction/api.ts";
import type { InputReportModel } from "#features/input-report/types.ts";
import type { TubingInstructionModel } from "#features/tubing-instruction/types.ts";
import type { AirliftHeader } from "../types";
import { useReference } from "#shared/hooks/useReference.ts";
import { employeeName } from "#shared/utils/employeeName.ts";
import type { Drillhole } from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

/**
 * Cross-feature page data for the Airlift sheet: reference lists, the
 * hole's Input Report / Tubing Instruction sources, the header fields derived
 * from them, and the defaults used when a blank sheet is created.
 */
export function useAirliftPageData(
  hole: Drillhole | null,
  generalInfo: GeneralInfo | null,
) {
  const { employees, subcontractors, casingEquipments, screenMaterials } =
    useReference();

  // Read realised logging depths and the physically installed tubing depth.
  // The source belongs to the selected hole, not to a specific Airlift Run.
  const [sources, setSources] = useState<{
    holeId: string;
    input: InputReportModel | null;
    tubing: TubingInstructionModel | null;
  } | null>(null);
  const [sourcesError, setSourcesError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSources(null);
    setSourcesError(null);
    if (!hole?.holeId) return;

    const holeId = hole.holeId;
    void Promise.all([fetchInputReport(holeId), fetchTubingInstruction(holeId)])
      .then(([input, tubing]) => {
        if (!cancelled) setSources({ holeId, input, tubing });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSourcesError(
            error instanceof Error
              ? error.message
              : "Unable to load WellCAD/Tubing data.",
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [hole?.holeId]);

  const sourcesReady = Boolean(hole && sources?.holeId === hole.holeId);
  const derivedHeader = useMemo((): Partial<AirliftHeader> | null => {
    if (!sourcesReady || !sources) return null;

    const casingEquipment =
      (sources.tubing?.intervals ?? [])
        .map((interval) =>
          casingEquipments.find((item) => item.id === interval.tubeTypeId),
        )
        .find((item) => item?.caseType === "UpperCasing") ??
      (sources.tubing?.intervals ?? [])
        .map((interval) =>
          casingEquipments.find((item) => item.id === interval.tubeTypeId),
        )
        .find((item) => item?.caseType === "LowerCasing");
    const screenMaterial = screenMaterials.find(
      (item) => item.id === generalInfo?.screenMaterialId,
    );

    // Only override fields backed by an available source. Missing source data
    // must not silently erase values in already-saved sessions.
    const derived: Partial<AirliftHeader> = {};
    if (sources.input?.topScreenRealisedM != null) {
      derived.screenTopM = sources.input.topScreenRealisedM;
    }
    if (sources.input?.bottomScreenRealisedM != null) {
      derived.screenBottomM = sources.input.bottomScreenRealisedM;
    }
    if (sources.tubing?.tubingBottomDepth != null) {
      derived.theoreticalDepthM = sources.tubing.tubingBottomDepth;
    }
    // These are complete AirliftPipe values, not just partial pipe patches.
    // Only build a pipe when some authoritative information is available.
    if (casingEquipment || generalInfo?.nominalDiameterUpperCasing != null) {
      derived.casing = {
        role: "casing",
        type: casingEquipment?.nameEn ?? "",
        insideDiameterMm: generalInfo?.nominalDiameterUpperCasing ?? null,
      };
    }
    if (
      screenMaterial ||
      generalInfo?.nominalDiameterLowerCasing != null ||
      generalInfo?.nominalDiameterUpperCasing != null
    ) {
      derived.screen = {
        role: "screen",
        type: screenMaterial?.name ?? "",
        insideDiameterMm:
          generalInfo?.nominalDiameterLowerCasing ??
          generalInfo?.nominalDiameterUpperCasing ??
          null,
      };
    }
    return derived;
  }, [sourcesReady, sources, casingEquipments, screenMaterials, generalInfo]);

  // Only used when a hole has no sheet yet and a blank one is created.
  const defaults = useMemo(
    () => ({
      header: {
        wellId: hole?.holeId ?? "",
        theoreticalDepthM: null,
        casing: {
          role: "casing" as const,
          type: "",
          insideDiameterMm: generalInfo?.nominalDiameterUpperCasing ?? null,
        },
        screen: {
          role: "screen" as const,
          type: "",
          insideDiameterMm: generalInfo?.nominalDiameterLowerCasing ?? null,
        },
        compressorType:
          subcontractors.find(
            (item) => item.id === generalInfo?.subContractorId,
          )?.name ?? "",
      },

      reception: {
        supervisor: employeeName(
          employees.find((item) => item.id === generalInfo?.supervisorId),
        ),
        supervisorId: generalInfo?.supervisorId
          ? Number(generalInfo.supervisorId)
          : null,
        hydrogeologist: employeeName(
          employees.find((item) => item.id === generalInfo?.hydrogeologistId),
        ),
        hydrogeologistId: generalInfo?.hydrogeologistId
          ? Number(generalInfo.hydrogeologistId)
          : null,
      },
    }),
    [hole, generalInfo, employees, subcontractors],
  );

  return {
    employees,
    sourcesError,
    sourcesReady,
    derivedHeader,
    defaults,
  };
}
