import { AppSelect } from "#shared/form/AppSelect.tsx";
import { GeneralInfoCard } from "../GeneralInfoCard";
import { GeneralInfoRow, ReadValue } from "../GeneralInfoRow";

import type {
  Supplier,
  CasingCategory,
  FillingMaterialCategory,
} from "#shared/types/common.types.ts";
import type { GeneralInfo } from "#shared/types/generalInfo.types.ts";

type SupplierCategory = CasingCategory | FillingMaterialCategory;

type SuppliersCardProps = {
  isEditing: boolean;

  generalInfo: GeneralInfo | null;

  suppliers: Supplier[];
  isSuppliersLoading: boolean;

  onChangeValue: (rowId: keyof GeneralInfo, value: string) => void;
  holeSubPurpose?: string | null;
};

export function SuppliersCard({
  isEditing,
  generalInfo,
  suppliers,
  isSuppliersLoading,
  onChangeValue,
}: SuppliersCardProps) {
  /*
   * A crossover supplier only applies when the string actually has a
   * reducer-crossover. The field stayed editable with
   * Reducer - Crossover = No, so a hole could carry a supplier for a
   * part it does not have (TC-GEN-407).
   */
  const hasCrossover = generalInfo?.isCrossoverReducer ?? false;

  function renderSupplierField(
    rowId: keyof GeneralInfo,
    supplierId: string | undefined,
    category: SupplierCategory,
    options: { disabled?: boolean } = {},
  ) {
    /*
     * The API returns suppliers as plain id/name pairs with no category
     * metadata, so an uncategorised supplier applies to every field. The
     * previous version required a category match, which meant the predicate
     * was false for every supplier and each dropdown rendered empty.
     */
    const filteredSuppliers = suppliers.filter((supplier) => {
      const casingCategories = supplier.supplyCasingMaterialCategory ?? [];
      const fillingCategories = supplier.supplyFillingMaterialCategory ?? [];

      if (casingCategories.length === 0 && fillingCategories.length === 0) {
        return true;
      }

      return (
        casingCategories.includes(category as CasingCategory) ||
        fillingCategories.includes(category as FillingMaterialCategory)
      );
    });

    const selectedSupplier = filteredSuppliers.find(
      (supplier) => supplier.id === supplierId,
    );

    if (!isEditing) {
      return (
        <ReadValue>
          {options.disabled ? "" : (selectedSupplier?.name ?? "")}
        </ReadValue>
      );
    }

    return (
      <AppSelect
        value={options.disabled ? "" : (supplierId ?? "")}
        disabled={options.disabled}
        loading={isSuppliersLoading}
        placeholder="Select supplier"
        options={filteredSuppliers.map((supplier) => ({
          id: supplier.id,
          label: supplier.name,
        }))}
        onChange={(newSupplierId) => {
          onChangeValue(rowId, newSupplierId);
        }}
      />
    );
  }

  return (
    <GeneralInfoCard title="Suppliers">
      <GeneralInfoRow label="Supplier Upper Casing">
        {renderSupplierField(
          "upperCasingSupplierId",
          generalInfo?.upperCasingSupplierId,
          "UpperCasing",
        )}
      </GeneralInfoRow>
      <GeneralInfoRow
        label="Supplier Crossover"
        muted={!hasCrossover}
        hint={
          isEditing && !hasCrossover
            ? "Set Reducer - Crossover to Yes on the Casing / Screen sheet."
            : undefined
        }
      >
        {renderSupplierField(
          "crossoverSupplierId",
          generalInfo?.crossoverSupplierId,
          "Crossover",
          { disabled: !hasCrossover },
        )}
      </GeneralInfoRow>
      <GeneralInfoRow label="Supplier Lower Casing">
        {renderSupplierField(
          "lowerCasingSupplierId",
          generalInfo?.lowerCasingSupplierId,
          "LowerCasing",
        )}
      </GeneralInfoRow>
      <GeneralInfoRow label="Supplier Centraliser">
        {renderSupplierField(
          "centraliserSupplierId",
          generalInfo?.centraliserSupplierId,
          "Centraliser",
        )}
      </GeneralInfoRow>
      <GeneralInfoRow label="Supplier Screen">
        {renderSupplierField(
          "screenSupplierId",
          generalInfo?.screenSupplierId,
          "Screen",
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Supplier Bottom Cap">
        {renderSupplierField(
          "bottomCapSupplierId",
          generalInfo?.bottomCapSupplierId,
          "BottomCap",
        )}
      </GeneralInfoRow>
      <GeneralInfoRow label="Supplier Head Cap">
        {renderSupplierField(
          "headCapSupplierId",
          generalInfo?.headCapSupplierId,
          "HeadCap",
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Supplier Clay">
        {renderSupplierField(
          "claySupplierId",
          generalInfo?.claySupplierId,
          "Clay",
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Supplier Gravel">
        {renderSupplierField(
          "gravelSupplierId",
          generalInfo?.gravelSupplierId,
          "Gravel",
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Supplier Cement">
        {renderSupplierField(
          "cemenetSupplierId",
          generalInfo?.cemenetSupplierId,
          "Cement",
        )}
      </GeneralInfoRow>

      <GeneralInfoRow label="Supplier Gel Cement">
        {renderSupplierField(
          "gelCementSupplierId",
          generalInfo?.gelCementSupplierId,
          "GelCement",
        )}
      </GeneralInfoRow>
    </GeneralInfoCard>
  );
}
