import type { ComponentType } from 'react'
import { LabArch, LabData, LabParallel, LabRefine, LabSft, LabTokens, LabTrain } from './labsA'
import { LabCompress, LabDeploy, LabDistill, LabEval, LabImprove, LabInference, LabRl } from './labsB'

/** One interactive lab per stage, in stage order. */
export const LABS: ComponentType[] = [LabData, LabRefine, LabTokens, LabArch, LabParallel, LabTrain, LabSft, LabRl, LabDistill, LabEval, LabCompress, LabInference, LabDeploy, LabImprove]
