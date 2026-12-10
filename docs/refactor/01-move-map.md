# Frontend move map

This map is what the move script applied (`refactor(frontend): move …` commits). Paths are relative to `frontend/src/`; `../scripts/` means `frontend/scripts/`. These files stay where they are: `main.tsx`, `index.css`, `version.ts`, `vite-env.d.ts`, `assets/BE-logo_color_black.svg`.

Every tracked file under `src/` appears exactly once. The script checked this before moving anything.

## shared

| Old | New |
|---|---|
| `api/base.ts` | `shared/api/base.ts` |
| `api/endpoints.ts` | `shared/api/endpoints.ts` |
| `api/project.api.ts` | `shared/api/project.api.ts` |
| `api/reference.api.ts` | `shared/api/reference.api.ts` |
| `components/ui/Button.tsx` | `shared/ui/Button.tsx` |
| `components/ui/Pagination.tsx` | `shared/ui/Pagination.tsx` |
| `components/ui/StatusBanner.tsx` | `shared/ui/StatusBanner.tsx` |
| `components/helper/PageActions.tsx` | `shared/ui/PageActions.tsx` |
| `components/helper/PageStates.tsx` | `shared/ui/PageStates.tsx` |
| `components/layout/InstructionHeader.tsx` | `shared/ui/InstructionHeader.tsx` |
| `components/helper/createId.ts` | `shared/utils/createId.ts` |
| `components/helper/createId.test.ts` | `shared/utils/createId.test.ts` |
| `components/form/NumericInput.tsx` | `shared/form/NumericInput.tsx` |
| `components/form/AppSelect.tsx` | `shared/form/AppSelect.tsx` |
| `components/form/AppCheckbox.tsx` | `shared/form/AppCheckbox.tsx` |
| `components/form/SearchableSelect.tsx` | `shared/form/SearchableSelect.tsx` |
| `components/form/WaterQualitySelect.tsx` | `shared/form/WaterQualitySelect.tsx` |
| `hooks/useReference.ts` | `shared/hooks/useReference.ts` |
| `hooks/useSaveStatus.ts` | `shared/hooks/useSaveStatus.ts` |
| `hooks/useUnsavedChanges.ts` | `shared/hooks/useUnsavedChanges.ts` |
| `hooks/useHoleIdInUrl.ts` | `shared/hooks/useHoleIdInUrl.ts` |
| `store/useReferenceDataStore.ts` | `shared/store/useReferenceDataStore.ts` |
| `store/useSelectedDrillholeStore.ts` | `shared/store/useSelectedDrillholeStore.ts` |
| `i18n/I18nProvider.tsx` | `shared/i18n/I18nProvider.tsx` |
| `i18n/LocalizedText.tsx` | `shared/i18n/LocalizedText.tsx` |
| `i18n/context.ts` | `shared/i18n/context.ts` |
| `i18n/i18n.test.ts` | `shared/i18n/i18n.test.ts` |
| `i18n/locales.ts` | `shared/i18n/locales.ts` |
| `i18n/messages/en.ts` | `shared/i18n/messages/en.ts` |
| `i18n/messages/fr.ts` | `shared/i18n/messages/fr.ts` |
| `i18n/messages/mn.ts` | `shared/i18n/messages/mn.ts` |
| `i18n/translate.ts` | `shared/i18n/translate.ts` |
| `i18n/tubingFeedbackLabels.ts` | `shared/i18n/tubingFeedbackLabels.ts` |
| `i18n/useTranslation.ts` | `shared/i18n/useTranslation.ts` |
| `i18n/coverage.ts` | `../scripts/i18n-coverage.ts` |
| `i18n/reviewTranslations.ts` | `../scripts/i18n-review.ts` |
| `types/common.types.ts` | `shared/types/common.types.ts` |
| `utils/format.ts` | `shared/utils/format.ts` |
| `utils/format.test.ts` | `shared/utils/format.test.ts` |
| `utils/employeeName.ts` | `shared/utils/employeeName.ts` |
| `utils/employeeName.test.ts` | `shared/utils/employeeName.test.ts` |
| `utils/pagination.ts` | `shared/utils/pagination.ts` |
| `utils/pagination.test.ts` | `shared/utils/pagination.test.ts` |
| `utils/mapWithConcurrency.ts` | `shared/utils/mapWithConcurrency.ts` |
| `utils/mapWithConcurrency.test.ts` | `shared/utils/mapWithConcurrency.test.ts` |
| `utils/diameterConverter.ts` | `shared/utils/diameterConverter.ts` |
| `utils/diameterConverter.test.ts` | `shared/utils/diameterConverter.test.ts` |
| `utils/intervalValidation.ts` | `shared/utils/intervalValidation.ts` |
| `utils/intervalValidation.test.ts` | `shared/utils/intervalValidation.test.ts` |
| `utils/instructionFooterDate.ts` | `shared/utils/instructionFooterDate.ts` |
| `utils/instructionFooterDate.test.ts` | `shared/utils/instructionFooterDate.test.ts` |
| `utils/instructionDepth.ts` | `shared/utils/instructionDepth.ts` |
| `utils/instructionDepth.test.ts` | `shared/utils/instructionDepth.test.ts` |
| `utils/reamingVisibility.ts` | `shared/utils/reamingVisibility.ts` |
| `utils/reamingVisibility.test.ts` | `shared/utils/reamingVisibility.test.ts` |
| `utils/holeOptions.ts` | `shared/utils/holeOptions.ts` |
| `utils/holeOptions.test.ts` | `shared/utils/holeOptions.test.ts` |
| `utils/concreteApron.ts` | `shared/utils/concreteApron.ts` |
| `utils/concreteApron.test.ts` | `shared/utils/concreteApron.test.ts` |
| `utils/casingPurpose.ts` | `shared/utils/casingPurpose.ts` |
| `utils/casingPurpose.test.ts` | `shared/utils/casingPurpose.test.ts` |
| `utils/waterQuality.ts` | `shared/utils/waterQuality.ts` |
| `utils/waterQuality.test.ts` | `shared/utils/waterQuality.test.ts` |

## app

| Old | New |
|---|---|
| `App.tsx` | `app/App.tsx` |
| `components/layout/AppLayout.tsx` | `app/layout/AppLayout.tsx` |
| `components/layout/RouteFallbacks.tsx` | `app/layout/RouteFallbacks.tsx` |
| `components/layout/Sidebar.tsx` | `app/layout/Sidebar.tsx` |
| `components/layout/menuItems.ts` | `app/layout/menuItems.ts` |
| `components/layout/menuItems.test.ts` | `app/layout/menuItems.test.ts` |
| `components/layout/useMediaQuery.ts` | `app/layout/useMediaQuery.ts` |
| `components/layout/sidebar/Hint.tsx` | `app/layout/sidebar/Hint.tsx` |
| `components/layout/sidebar/SidebarFooter.tsx` | `app/layout/sidebar/SidebarFooter.tsx` |
| `components/layout/sidebar/SidebarHeader.tsx` | `app/layout/sidebar/SidebarHeader.tsx` |
| `components/layout/sidebar/SidebarItem.tsx` | `app/layout/sidebar/SidebarItem.tsx` |
| `components/layout/sidebar/SidebarSection.tsx` | `app/layout/sidebar/SidebarSection.tsx` |
| `components/layout/sidebar/styles.ts` | `app/layout/sidebar/styles.ts` |
| `components/layout/topbar/LanguageMenu.tsx` | `app/layout/topbar/LanguageMenu.tsx` |
| `components/layout/topbar/TopBar.tsx` | `app/layout/topbar/TopBar.tsx` |
| `components/layout/topbar/UserMenu.tsx` | `app/layout/topbar/UserMenu.tsx` |
| `components/layout/topbar/styles.ts` | `app/layout/topbar/styles.ts` |
| `components/layout/topbar/useDropdown.ts` | `app/layout/topbar/useDropdown.ts` |
| `store/useLayoutStore.ts` | `app/layout/useLayoutStore.ts` |
| `components/layout/SessionMonitor.tsx` | `app/session/SessionMonitor.tsx` |
| `api/health.api.ts` | `app/session/health.api.ts` |
| `api/user.api.ts` | `app/session/user.api.ts` |
| `hooks/useConnectionStatus.ts` | `app/session/useConnectionStatus.ts` |
| `hooks/useCurrentUser.ts` | `app/session/useCurrentUser.ts` |
| `store/useConnectionStore.ts` | `app/session/useConnectionStore.ts` |
| `store/useCurrentUserStore.ts` | `app/session/useCurrentUserStore.ts` |
| `types/currentUser.ts` | `app/session/currentUser.types.ts` |
| `types/health.ts` | `app/session/health.types.ts` |
| `utils/currentUser.ts` | `app/session/currentUser.ts` |
| `utils/currentUser.test.ts` | `app/session/currentUser.test.ts` |
| `utils/connection.ts` | `app/session/connection.ts` |
| `utils/connection.test.ts` | `app/session/connection.test.ts` |
| `utils/accessLevel.ts` | `app/session/accessLevel.ts` |

## wellcad-import

| Old | New |
|---|---|
| `pages/WellcadImportPage.tsx` | `features/wellcad-import/WellcadImportPage.tsx` |
| `components/import/WellcadImportPanel.tsx` | `features/wellcad-import/WellcadImportPanel.tsx` |
| `api/wellcadImport.api.ts` | `features/wellcad-import/api.ts` |
| `utils/wellcad/parseWellcadWcl.ts` | `features/wellcad-import/parseWellcadWcl.ts` |
| `utils/wellcad/parseWellcadWcl.test.ts` | `features/wellcad-import/parseWellcadWcl.test.ts` |
| `utils/wellcad/wellIdMatch.ts` | `features/wellcad-import/wellIdMatch.ts` |
| `utils/wellcad/wellIdMatch.test.ts` | `features/wellcad-import/wellIdMatch.test.ts` |

## reference-tables

| Old | New |
|---|---|
| `pages/ReferenceTablesPage.tsx` | `features/reference-tables/ReferenceTablesPage.tsx` |
| `api/referenceTable.api.ts` | `features/reference-tables/api.ts` |
| `types/referenceTable.types.ts` | `features/reference-tables/types.ts` |
| `utils/referenceLookup.ts` | `features/reference-tables/referenceLookup.ts` |
| `utils/referenceLookup.test.ts` | `features/reference-tables/referenceLookup.test.ts` |
| `utils/referenceColumnOptions.ts` | `features/reference-tables/referenceColumnOptions.ts` |
| `utils/referenceColumnOptions.test.ts` | `features/reference-tables/referenceColumnOptions.test.ts` |
| `constants/referenceTables.ts` | `features/reference-tables/constants.ts` |

## lithology

| Old | New |
|---|---|
| `components/helper/LithologicalLogDiagram.tsx` | `features/lithology/LithologicalLogDiagram.tsx` |
| `components/helper/LithologyLayerEditor.tsx` | `features/lithology/LithologyLayerEditor.tsx` |
| `hooks/useLithologyLayers.ts` | `features/lithology/useLithologyLayers.ts` |
| `api/lithologyLayer.api.ts` | `features/lithology/api.ts` |
| `types/lithology.types.ts` | `features/lithology/types.ts` |

## well-diagram

| Old | New |
|---|---|
| `components/diagram/CasingString.tsx` | `features/well-diagram/components/CasingString.tsx` |
| `utils/DiagramPatterns.tsx` | `features/well-diagram/components/DiagramPatterns.tsx` |
| `utils/casingString.ts` | `features/well-diagram/utils/casingString.ts` |
| `utils/casingString.test.ts` | `features/well-diagram/utils/casingString.test.ts` |
| `utils/casingEquipment.ts` | `features/well-diagram/utils/casingEquipment.ts` |
| `utils/tubingCentralizerPosition.ts` | `features/well-diagram/utils/tubingCentralizerPosition.ts` |
| `utils/tubingCentralizerPosition.test.ts` | `features/well-diagram/utils/tubingCentralizerPosition.test.ts` |
| `utils/tubingHeadCapGeometry.ts` | `features/well-diagram/utils/tubingHeadCapGeometry.ts` |
| `utils/tubingHeadCapGeometry.test.ts` | `features/well-diagram/utils/tubingHeadCapGeometry.test.ts` |
| `utils/casingVolume.ts` | `features/well-diagram/utils/casingVolume.ts` |
| `utils/casingVolume.test.ts` | `features/well-diagram/utils/casingVolume.test.ts` |

## caliper

| Old | New |
|---|---|
| `pages/CaliperPage.tsx` | `features/caliper/CaliperPage.tsx` |
| `components/caliper/CaliperImportCard.tsx` | `features/caliper/components/CaliperImportCard.tsx` |
| `components/caliper/CaliperNumberCell.tsx` | `features/caliper/components/CaliperNumberCell.tsx` |
| `components/caliper/CaliperSummaryCard.tsx` | `features/caliper/components/CaliperSummaryCard.tsx` |
| `components/caliper/CaliperTable.tsx` | `features/caliper/components/CaliperTable.tsx` |
| `hooks/useCaliper.ts` | `features/caliper/hooks/useCaliper.ts` |
| `mappers/mapCaliperLog.ts` | `features/caliper/utils/mapCaliperLog.ts` |
| `utils/caliperCalculations.ts` | `features/caliper/utils/caliperCalculations.ts` |
| `utils/caliperCalculations.test.ts` | `features/caliper/utils/caliperCalculations.test.ts` |
| `utils/lasParser.ts` | `features/caliper/utils/lasParser.ts` |
| `utils/lasParser.test.ts` | `features/caliper/utils/lasParser.test.ts` |
| `api/caliper.api.ts` | `features/caliper/api.ts` |
| `types/caliper.types.ts` | `features/caliper/types.ts` |

## airlift

| Old | New |
|---|---|
| `pages/AirliftPage.tsx` | `features/airlift/AirliftPage.tsx` |
| `components/airlift/AirliftFields.tsx` | `features/airlift/components/AirliftFields.tsx` |
| `components/airlift/AirliftHeaderCard.tsx` | `features/airlift/components/AirliftHeaderCard.tsx` |
| `components/airlift/AirliftPrintView.tsx` | `features/airlift/components/AirliftPrintView.tsx` |
| `components/airlift/AirliftReceptionCard.tsx` | `features/airlift/components/AirliftReceptionCard.tsx` |
| `components/airlift/AirliftStepTable.tsx` | `features/airlift/components/AirliftStepTable.tsx` |
| `hooks/useAirlift.ts` | `features/airlift/hooks/useAirlift.ts` |
| `utils/airliftCalculations.ts` | `features/airlift/utils/airliftCalculations.ts` |
| `utils/airliftCalculations.test.ts` | `features/airlift/utils/airliftCalculations.test.ts` |
| `utils/airliftDuration.ts` | `features/airlift/utils/airliftDuration.ts` |
| `utils/airliftDuration.test.ts` | `features/airlift/utils/airliftDuration.test.ts` |
| `utils/airliftFlowLabels.ts` | `features/airlift/utils/airliftFlowLabels.ts` |
| `utils/airliftFlowLabels.test.ts` | `features/airlift/utils/airliftFlowLabels.test.ts` |
| `utils/airliftSessionLabels.ts` | `features/airlift/utils/airliftSessionLabels.ts` |
| `utils/airliftSessions.ts` | `features/airlift/utils/airliftSessions.ts` |
| `utils/airliftSessions.test.ts` | `features/airlift/utils/airliftSessions.test.ts` |
| `utils/developmentFromAirlift.ts` | `features/airlift/utils/developmentFromAirlift.ts` |
| `utils/developmentFromAirlift.test.ts` | `features/airlift/utils/developmentFromAirlift.test.ts` |
| `api/airlift.api.ts` | `features/airlift/api.ts` |
| `types/airlift.types.ts` | `features/airlift/types.ts` |

## log-completion

| Old | New |
|---|---|
| `pages/LogCompletionPage.tsx` | `features/log-completion/LogCompletionPage.tsx` |
| `components/log-completion/LogCompletionBlankForm.tsx` | `features/log-completion/components/LogCompletionBlankForm.tsx` |
| `hooks/useLogCompletion.ts` | `features/log-completion/hooks/useLogCompletion.ts` |
| `utils/blankForm.ts` | `features/log-completion/utils/blankForm.ts` |
| `utils/blankForm.test.ts` | `features/log-completion/utils/blankForm.test.ts` |
| `utils/logCompletionBounds.ts` | `features/log-completion/utils/logCompletionBounds.ts` |
| `utils/logCompletionValidation.ts` | `features/log-completion/utils/logCompletionValidation.ts` |
| `utils/logCompletionValidation.test.ts` | `features/log-completion/utils/logCompletionValidation.test.ts` |
| `utils/completionCalculations.ts` | `features/log-completion/utils/completionCalculations.ts` |
| `utils/completionCalculations.test.ts` | `features/log-completion/utils/completionCalculations.test.ts` |
| `api/logCompletion.api.ts` | `features/log-completion/api.ts` |
| `types/logCompletion.types.ts` | `features/log-completion/types.ts` |

## input-report

| Old | New |
|---|---|
| `pages/InputReportPage.tsx` | `features/input-report/InputReportPage.tsx` |
| `components/input-report/AirliftDevelopmentPreview.tsx` | `features/input-report/AirliftDevelopmentPreview.tsx` |
| `hooks/useInputReport.ts` | `features/input-report/useInputReport.ts` |
| `api/inputReport.api.ts` | `features/input-report/api.ts` |
| `types/inputReport.types.ts` | `features/input-report/types.ts` |
| `utils/wellcad/mergeSavedWellcad.ts` | `features/input-report/mergeSavedWellcad.ts` |
| `utils/wellcad/mergeSavedWellcad.test.ts` | `features/input-report/mergeSavedWellcad.test.ts` |

## completion-report

| Old | New |
|---|---|
| `pages/CompletionReportPage.tsx` | `features/completion-report/CompletionReportPage.tsx` |
| `components/completion-report/CompletionReportSheet.tsx` | `features/completion-report/CompletionReportSheet.tsx` |
| `components/completion-report/CompletionReportTopInfo.tsx` | `features/completion-report/CompletionReportTopInfo.tsx` |
| `utils/phaseGrouping.ts` | `features/completion-report/phaseGrouping.ts` |
| `utils/phaseGrouping.test.ts` | `features/completion-report/phaseGrouping.test.ts` |

## final-report

| Old | New |
|---|---|
| `pages/FinalReportPage.tsx` | `features/final-report/FinalReportPage.tsx` |
| `components/final-report/FinalReportDiagram.tsx` | `features/final-report/components/FinalReportDiagram.tsx` |
| `components/final-report/FinalReportSheet.tsx` | `features/final-report/components/FinalReportSheet.tsx` |
| `components/final-report/FinalReportTopInfo.tsx` | `features/final-report/components/FinalReportTopInfo.tsx` |
| `components/final-report/FinalReportZoneTable.tsx` | `features/final-report/components/FinalReportZoneTable.tsx` |
| `components/final-report/finalReportText.ts` | `features/final-report/components/finalReportText.ts` |
| `utils/finalWellProfile.ts` | `features/final-report/utils/finalWellProfile.ts` |
| `utils/finalWellProfile.test.ts` | `features/final-report/utils/finalWellProfile.test.ts` |
| `utils/completionVolumes.ts` | `features/final-report/utils/completionVolumes.ts` |
| `utils/completionVolumes.test.ts` | `features/final-report/utils/completionVolumes.test.ts` |
| `utils/zoneBoundaries.ts` | `features/final-report/utils/zoneBoundaries.ts` |
| `utils/zoneBoundaries.test.ts` | `features/final-report/utils/zoneBoundaries.test.ts` |

## tubing-instruction

| Old | New |
|---|---|
| `pages/TubingInstructionPage.tsx` | `features/tubing-instruction/TubingInstructionPage.tsx` |
| `components/tubing-instruction/TubingComponentSummary.tsx` | `features/tubing-instruction/components/TubingComponentSummary.tsx` |
| `components/tubing-instruction/TubingInstructionDiagram.tsx` | `features/tubing-instruction/components/TubingInstructionDiagram.tsx` |
| `components/tubing-instruction/TubingInstructionFooter.tsx` | `features/tubing-instruction/components/TubingInstructionFooter.tsx` |
| `components/tubing-instruction/TubingInstructionReportView.tsx` | `features/tubing-instruction/components/TubingInstructionReportView.tsx` |
| `components/tubing-instruction/TubingInstructionTopInfo.tsx` | `features/tubing-instruction/components/TubingInstructionTopInfo.tsx` |
| `components/tubing-instruction/TubingIntervalEditor.tsx` | `features/tubing-instruction/components/TubingIntervalEditor.tsx` |
| `components/tubing-instruction/TubingIntervalTable.tsx` | `features/tubing-instruction/components/TubingIntervalTable.tsx` |
| `components/tubing-instruction/TubingPrintSummaryPages.tsx` | `features/tubing-instruction/components/TubingPrintSummaryPages.tsx` |
| `components/tubing-instruction/TubingSectionTotals.tsx` | `features/tubing-instruction/components/TubingSectionTotals.tsx` |
| `components/tubing-instruction/helpers/AboveGroundLength.tsx` | `features/tubing-instruction/components/helpers/AboveGroundLength.tsx` |
| `components/tubing-instruction/helpers/TotalScreenLength.tsx` | `features/tubing-instruction/components/helpers/TotalScreenLength.tsx` |
| `components/tubing-instruction/helpers/TotalTubingLength.tsx` | `features/tubing-instruction/components/helpers/TotalTubingLength.tsx` |
| `hooks/useTubingInstruction.ts` | `features/tubing-instruction/hooks/useTubingInstruction.ts` |
| `mappers/mapTubingInstructionToReport.ts` | `features/tubing-instruction/utils/mapTubingInstructionToReport.ts` |
| `utils/casingLengthOptions.ts` | `features/tubing-instruction/utils/casingLengthOptions.ts` |
| `utils/casingLengthOptions.test.ts` | `features/tubing-instruction/utils/casingLengthOptions.test.ts` |
| `utils/tubingCentralizer.ts` | `features/tubing-instruction/utils/tubingCentralizer.ts` |
| `utils/tubingCentralizer.test.ts` | `features/tubing-instruction/utils/tubingCentralizer.test.ts` |
| `utils/tubingComponentSummary.ts` | `features/tubing-instruction/utils/tubingComponentSummary.ts` |
| `utils/tubingComponentSummary.test.ts` | `features/tubing-instruction/utils/tubingComponentSummary.test.ts` |
| `utils/tubingDiagramGeometry.ts` | `features/tubing-instruction/utils/tubingDiagramGeometry.ts` |
| `utils/tubingDiagramGeometry.test.ts` | `features/tubing-instruction/utils/tubingDiagramGeometry.test.ts` |
| `utils/tubingDiameters.ts` | `features/tubing-instruction/utils/tubingDiameters.ts` |
| `utils/tubingDiameters.test.ts` | `features/tubing-instruction/utils/tubingDiameters.test.ts` |
| `utils/tubingLengthInput.ts` | `features/tubing-instruction/utils/tubingLengthInput.ts` |
| `utils/tubingLengthInput.test.ts` | `features/tubing-instruction/utils/tubingLengthInput.test.ts` |
| `utils/tubingSections.ts` | `features/tubing-instruction/utils/tubingSections.ts` |
| `utils/tubingSections.test.ts` | `features/tubing-instruction/utils/tubingSections.test.ts` |
| `utils/tubingWarnings.ts` | `features/tubing-instruction/utils/tubingWarnings.ts` |
| `utils/tubingWarnings.test.ts` | `features/tubing-instruction/utils/tubingWarnings.test.ts` |
| `utils/deriveScreenDepths.ts` | `features/tubing-instruction/utils/deriveScreenDepths.ts` |
| `api/tubingInstruction.api.ts` | `features/tubing-instruction/api.ts` |
| `types/tubingInstruction.types.ts` | `features/tubing-instruction/types.ts` |

## completion-instruction

| Old | New |
|---|---|
| `pages/CompletionInstructionPage.tsx` | `features/completion-instruction/CompletionInstructionPage.tsx` |
| `components/completion-instruction/CompletionInstructionDiagram.tsx` | `features/completion-instruction/components/CompletionInstructionDiagram.tsx` |
| `components/completion-instruction/CompletionInstructionFooter.tsx` | `features/completion-instruction/components/CompletionInstructionFooter.tsx` |
| `components/completion-instruction/CompletionInstructionReportView.tsx` | `features/completion-instruction/components/CompletionInstructionReportView.tsx` |
| `components/completion-instruction/CompletionInstructionTopInfo.tsx` | `features/completion-instruction/components/CompletionInstructionTopInfo.tsx` |
| `components/completion-instruction/CompletionMaterial.tsx` | `features/completion-instruction/components/CompletionMaterial.tsx` |
| `components/completion-instruction/CompletionMaterialEditor.tsx` | `features/completion-instruction/components/CompletionMaterialEditor.tsx` |
| `components/completion-instruction/CompletionMaterialMeasurementTable.tsx` | `features/completion-instruction/components/CompletionMaterialMeasurementTable.tsx` |
| `components/completion-instruction/completionMaterial.utils.ts` | `features/completion-instruction/utils/completionMaterial.utils.ts` |
| `components/completion-instruction/completionMaterialPalette.test.ts` | `features/completion-instruction/utils/completionMaterialPalette.test.ts` |
| `hooks/useCompletionInstruction.ts` | `features/completion-instruction/hooks/useCompletionInstruction.ts` |
| `mappers/mapCompletionInstructionToReport.ts` | `features/completion-instruction/utils/mapCompletionInstructionToReport.ts` |
| `mappers/mapCompletionInstructionToReport.test.ts` | `features/completion-instruction/utils/mapCompletionInstructionToReport.test.ts` |
| `utils/casingDiameter.ts` | `features/completion-instruction/utils/casingDiameter.ts` |
| `utils/casingDiameter.test.ts` | `features/completion-instruction/utils/casingDiameter.test.ts` |
| `utils/completionFillExtent.ts` | `features/completion-instruction/utils/completionFillExtent.ts` |
| `utils/completionFillExtent.test.ts` | `features/completion-instruction/utils/completionFillExtent.test.ts` |
| `utils/fillingMaterialSpecs.ts` | `features/completion-instruction/utils/fillingMaterialSpecs.ts` |
| `utils/fillingMaterialSpecs.test.ts` | `features/completion-instruction/utils/fillingMaterialSpecs.test.ts` |
| `api/completionInstruction.api.ts` | `features/completion-instruction/api.ts` |
| `types/completionInstruction.types.ts` | `features/completion-instruction/types.ts` |

## drilling-instruction

| Old | New |
|---|---|
| `pages/DrillingInstructionPage.tsx` | `features/drilling-instruction/DrillingInstructionPage.tsx` |
| `components/drilling-instruction/BoreholeInstructionDiagram.tsx` | `features/drilling-instruction/components/BoreholeInstructionDiagram.tsx` |
| `components/drilling-instruction/DrillingInstructionFooter.tsx` | `features/drilling-instruction/components/DrillingInstructionFooter.tsx` |
| `components/drilling-instruction/DrillingInstructionReportView.tsx` | `features/drilling-instruction/components/DrillingInstructionReportView.tsx` |
| `components/drilling-instruction/DrillingInstructionTopInfo.tsx` | `features/drilling-instruction/components/DrillingInstructionTopInfo.tsx` |
| `mappers/mapGeneralInfoToDrillingInstruction.ts` | `features/drilling-instruction/mapGeneralInfoToDrillingInstruction.ts` |
| `types/drillingInstruction.types.ts` | `features/drilling-instruction/types.ts` |

## reaming-instruction

| Old | New |
|---|---|
| `pages/ReamingInstructionPage.tsx` | `features/reaming-instruction/ReamingInstructionPage.tsx` |
| `components/reaming-instruction/ReamingInstructionReportView.tsx` | `features/reaming-instruction/ReamingInstructionReportView.tsx` |
| `mappers/mapGeneralInfoReamingInstruction.ts` | `features/reaming-instruction/mapGeneralInfoReamingInstruction.ts` |
| `types/reamingInstruction.types.ts` | `features/reaming-instruction/types.ts` |

## general-info

| Old | New |
|---|---|
| `pages/GeneralInfoPage.tsx` | `features/general-info/GeneralInfoPage.tsx` |
| `pages/WellPassportPage.tsx` | `features/general-info/WellPassportPage.tsx` |
| `components/general-info/GeneralInfoCard.tsx` | `features/general-info/components/GeneralInfoCard.tsx` |
| `components/general-info/GeneralInfoCards.tsx` | `features/general-info/components/GeneralInfoCards.tsx` |
| `components/general-info/GeneralInfoEditingContext.ts` | `features/general-info/components/GeneralInfoEditingContext.ts` |
| `components/general-info/GeneralInfoPrintView.tsx` | `features/general-info/components/GeneralInfoPrintView.tsx` |
| `components/general-info/GeneralInfoRow.tsx` | `features/general-info/components/GeneralInfoRow.tsx` |
| `components/general-info/WellTimeline.tsx` | `features/general-info/components/WellTimeline.tsx` |
| `components/general-info/cards/CasingCard.tsx` | `features/general-info/components/cards/CasingCard.tsx` |
| `components/general-info/cards/DrillingCoringCard.tsx` | `features/general-info/components/cards/DrillingCoringCard.tsx` |
| `components/general-info/cards/MaterialsCard.tsx` | `features/general-info/components/cards/MaterialsCard.tsx` |
| `components/general-info/cards/ProjectInfoCard.tsx` | `features/general-info/components/cards/ProjectInfoCard.tsx` |
| `components/general-info/cards/ReamingCard.tsx` | `features/general-info/components/cards/ReamingCard.tsx` |
| `components/general-info/cards/StakeHolderCard.tsx` | `features/general-info/components/cards/StakeHolderCard.tsx` |
| `components/general-info/cards/SuppliersCard.tsx` | `features/general-info/components/cards/SuppliersCard.tsx` |
| `components/helper/DrillholeSelector.tsx` | `features/general-info/components/DrillholeSelector.tsx` |
| `hooks/useGeneralInfo.ts` | `features/general-info/hooks/useGeneralInfo.ts` |
| `utils/casingDiameterOptions.ts` | `features/general-info/utils/casingDiameterOptions.ts` |
| `utils/casingDiameterOptions.test.ts` | `features/general-info/utils/casingDiameterOptions.test.ts` |
| `utils/drillingDiameterOptions.ts` | `features/general-info/utils/drillingDiameterOptions.ts` |
| `utils/drillingDiameterOptions.test.ts` | `features/general-info/utils/drillingDiameterOptions.test.ts` |
| `utils/generalInfoValidation.ts` | `features/general-info/utils/generalInfoValidation.ts` |
| `utils/generalInfoValidation.test.ts` | `features/general-info/utils/generalInfoValidation.test.ts` |
| `utils/holeHeading.ts` | `features/general-info/utils/holeHeading.ts` |
| `utils/holeHeading.test.ts` | `features/general-info/utils/holeHeading.test.ts` |
| `utils/savePayload.ts` | `features/general-info/utils/savePayload.ts` |
| `utils/savePayload.test.ts` | `features/general-info/utils/savePayload.test.ts` |
| `utils/wellTimeline.ts` | `features/general-info/utils/wellTimeline.ts` |
| `utils/wellTimeline.test.ts` | `features/general-info/utils/wellTimeline.test.ts` |
| `api/generalInfo.api.ts` | `features/general-info/api.ts` |
| `types/generalInfo.types.ts` | `features/general-info/types.ts` |

## summary

| Old | New |
|---|---|
| `pages/SummaryPage.tsx` | `features/summary/SummaryPage.tsx` |
| `components/summary/SummaryWellPicker.tsx` | `features/summary/components/SummaryWellPicker.tsx` |
| `components/summary/WellDataPresenceTable.tsx` | `features/summary/components/WellDataPresenceTable.tsx` |
| `hooks/useSummary.ts` | `features/summary/hooks/useSummary.ts` |
| `hooks/useWellDataPresence.ts` | `features/summary/hooks/useWellDataPresence.ts` |
| `utils/holeProgress.ts` | `features/summary/utils/holeProgress.ts` |
| `utils/holeProgress.test.ts` | `features/summary/utils/holeProgress.test.ts` |
| `utils/overviewMetrics.ts` | `features/summary/utils/overviewMetrics.ts` |
| `utils/overviewMetrics.test.ts` | `features/summary/utils/overviewMetrics.test.ts` |
| `utils/summaryColumns.ts` | `features/summary/utils/summaryColumns.ts` |
| `utils/summaryColumns.test.ts` | `features/summary/utils/summaryColumns.test.ts` |
| `utils/summaryDepthFilter.ts` | `features/summary/utils/summaryDepthFilter.ts` |
| `utils/summaryDepthFilter.test.ts` | `features/summary/utils/summaryDepthFilter.test.ts` |
| `utils/summaryColumnFilters.ts` | `features/summary/utils/summaryColumnFilters.ts` |
| `utils/summaryColumnFilters.test.ts` | `features/summary/utils/summaryColumnFilters.test.ts` |
| `utils/summaryRow.ts` | `features/summary/utils/summaryRow.ts` |
| `utils/summaryRow.test.ts` | `features/summary/utils/summaryRow.test.ts` |
| `utils/wellDataReview.ts` | `features/summary/utils/wellDataReview.ts` |
| `utils/wellDataReview.test.ts` | `features/summary/utils/wellDataReview.test.ts` |
| `api/summary.api.ts` | `features/summary/api.ts` |

## masterfile-import

| Old | New |
|---|---|
| `pages/ImportPage.tsx` | `features/masterfile-import/ImportPage.tsx` |
| `hooks/useMasterfileImport.ts` | `features/masterfile-import/hooks/useMasterfileImport.ts` |
| `utils/masterfile/masterfile.test.ts` | `features/masterfile-import/utils/masterfile.test.ts` |
| `utils/masterfile/parseMasterfile.ts` | `features/masterfile-import/utils/parseMasterfile.ts` |
| `utils/masterfile/readWorkbook.ts` | `features/masterfile-import/utils/readWorkbook.ts` |
| `utils/masterfile/resolveMasterfile.ts` | `features/masterfile-import/utils/resolveMasterfile.ts` |
| `utils/masterfile/sheetGrid.ts` | `features/masterfile-import/utils/sheetGrid.ts` |

## shared-types

| Old | New |
|---|---|
| `features/general-info/types.ts` | `shared/types/generalInfo.types.ts` |
