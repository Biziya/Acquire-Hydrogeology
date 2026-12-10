/**
 * Every route the API exposes, in one place.
 *
 * The backend routes as `api/{Controller}/{Action}`, and BASE_URL already
 * carries the `/api` prefix, so paths here start at the controller name.
 */
export const ENDPOINTS = {
  /** Whether the API is up. No sign-in needed. See docs/backend-user-status-contract.md. */
  health: "/Health",

  /**
   * The signed-in user, re-verified by the backend on every call.
   * See docs/backend-user-status-contract.md.
   */
  user: {
    me: "/User/Me",
  },

  project: {
    getAll: "/Project/GetProjects",
  },

  /**
   * One call for every dropdown list. The backend deliberately exposes a
   * single aggregate rather than an endpoint per list.
   */
  referenceData: "/ReferenceData/GetAll",

  generalInfo: {
    get: (drillHoleId: string) => `/GeneralInfo/GetGeneralInfo/${drillHoleId}`,
    save: "/GeneralInfo/SaveGeneralInfo",
  },

  lithology: {
    get: (drillHoleId: string) =>
      `/LithologyLayer/GetLithologyLayersByDrillholeId/${drillHoleId}`,
    update: (drillHoleId: string) =>
      `/LithologyLayer/UpdateByDrillHoleId/${drillHoleId}`,
  },

  tubingInstruction: {
    get: (drillHoleId: string) =>
      `/TubingInstruction/GetTubingInstructionsByDrillholeId/${drillHoleId}`,
    update: "/TubingInstruction/UpdateTubingInstruction",
  },

  completionInstruction: {
    get: (drillHoleId: string) =>
      `/CompletionInstruction/GetCompletionInstructions/${drillHoleId}`,
    update: "/CompletionInstruction/UpdateCompletionInstruction",
  },

  logCompletion: {
    get: (drillHoleId: string) =>
      `/LogCompletion/GetLogCompletionByDrillholeId/${drillHoleId}`,
    update: "/LogCompletion/UpdateLogCompletion",
  },

  inputReport: {
    get: (drillHoleId: string) =>
      `/InputReport/GetInputReportByDrillholeId/${drillHoleId}`,
    update: "/InputReport/UpdateInputReport",
  },

  airlift: {
    list: (drillHoleId: string) =>
      `/Airlift/ListAirliftReportsByDrillHoleId/${encodeURIComponent(drillHoleId)}`,
    byId: (reportId: string) =>
      `/Airlift/GetAirliftReportById/${encodeURIComponent(reportId)}`,
    get: (drillHoleId: string) =>
      `/Airlift/GetAirliftReportByDrillholeId/${drillHoleId}`,
    update: "/Airlift/UpdateAirliftReport",
    deleteSession: (drillHoleId: string, reportId: string) =>
      `/Airlift/DeleteAirliftReport/${encodeURIComponent(drillHoleId)}/${encodeURIComponent(reportId)}`,
  },

  referenceTable: {
    definitions: "/ReferenceTable/GetDefinitions",
    rows: (key: string) => `/ReferenceTable/GetRows/${key}`,
    save: (key: string) => `/ReferenceTable/SaveRow/${key}`,
    remove: (key: string, id: string) =>
      `/ReferenceTable/DeleteRow/${key}/${encodeURIComponent(id)}`,
  },

  caliper: {
    get: (drillHoleId: string) =>
      `/Caliper/GetCaliperLogByDrillholeId/${drillHoleId}`,
    update: "/Caliper/UpdateCaliperLog",
    remove: (drillHoleId: string) =>
      `/Caliper/DeleteCaliperLog/${drillHoleId}`,
  },
} as const;
