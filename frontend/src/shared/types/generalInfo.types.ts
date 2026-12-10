export interface GeneralInfo {
  id: string;
  projectId: string;
  drillHoleId: string;

  clientId?: string;
  subContractorId?: string;
  hydrogeologistId?: string;
  supervisorId?: string;

  rigId?: string;

  finalDepthInstruction?: number;

  diameterId?: string;

  isCoring?: boolean;

  topCoringDepth?: number;
  bottomCoringDepth?: number;

  /**
   * Whether the hole is reamed at all. Mirrors isCoring: the reaming
   * depth and diameter only mean something when it is on.
   */
  isReaming?: boolean;
  reamingDepthInstruction?: number;
  reamingDiameterId?: string;

  nominalDiameterUpperCasing?: number;

  isCrossoverReducer?: boolean;

  /** Concrete apron at wellhead */
  isConcreteApron?: boolean | null;

  nominalDiameterLowerCasing?: number;

  numberOfCentraliser?: number;

  threadType?: string;

  screenMaterialId?: string;

  screenSlot?: number;

  clayPlugType?: string;

  gravelSizeId?: string;

  upperCasingSupplierId?: string;
  crossoverSupplierId?: string;
  lowerCasingSupplierId?: string;
  centraliserSupplierId?: string;
  screenSupplierId?: string;
  bottomCapSupplierId?: string;
  headCapSupplierId?: string;
  claySupplierId?: string;
  gravelSupplierId?: string;
  cemenetSupplierId?: string;
  gelCementSupplierId?: string;

  /**
   * When this sheet was first saved and when it last changed. The sheets
   * print the modified date so a reissued instruction carries the date it
   * was actually reissued, not the project's start date.
   */
  createdDate?: string;
  modifiedDate?: string;
}
