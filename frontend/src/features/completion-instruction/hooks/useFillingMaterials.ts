import { fetchReferenceRows } from "#features/reference-tables/api.ts";
import { mapFillingMaterialSpecs, SUPPORTED_FILLING_MATERIALS, type FillingMaterialSpecMap } from "../utils/fillingMaterialSpecs";
import { useEffect, useState } from "react";

/**
 * The filling-material specifications from the Reference Tables, loaded
 * once per page mount. Reports an error when any supported material type
 * is missing or invalid.
 */
export function useFillingMaterials() {
  const [materialSpecs, setMaterialSpecs] = useState<FillingMaterialSpecMap>({});
  const [materialSpecError, setMaterialSpecError] = useState<string | null>(null);
  const [materialSpecLoading, setMaterialSpecLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setMaterialSpecLoading(true);
    fetchReferenceRows("filling-materials")
      .then((rows) => {
        if (cancelled) return;
        const specs = mapFillingMaterialSpecs(rows);
        const missing = SUPPORTED_FILLING_MATERIALS.filter((type) => !specs[type]);
        if (missing.length) {
          setMaterialSpecError(`Reference Table has missing/invalid filling material specifications: ${missing.join(", ")}.`);
          return;
        }
        setMaterialSpecs(specs);
        setMaterialSpecError(null);
      })
      .catch(() => {
        if (!cancelled) setMaterialSpecError("Unable to load filling material properties from Reference Tables.");
      })
      .finally(() => { if (!cancelled) setMaterialSpecLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return { materialSpecs, materialSpecError, materialSpecLoading };
}
