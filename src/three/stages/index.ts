import type { ComponentType } from 'react'
import { S01DataCollection } from './s01DataCollection'
import { S02DataProcessing } from './s02DataProcessing'
import { S03Tokenization } from './s03Tokenization'
import { S04Architecture } from './s04Architecture'
import { S05GpuCluster } from './s05GpuCluster'
import { S06Pretraining } from './s06Pretraining'
import { S07PostTraining } from './s07PostTraining'
import { S08Reinforcement } from './s08Reinforcement'
import { S09Distillation } from './s09Distillation'
import { S10Evaluation } from './s10Evaluation'
import { S11Compression } from './s11Compression'
import { S12Inference } from './s12Inference'
import { S13Deployment } from './s13Deployment'
import { S14Improvement } from './s14Improvement'

/** One scene component per stage, authored in station-local space. */
export const SCENES: ComponentType[] = [
  S01DataCollection,
  S02DataProcessing,
  S03Tokenization,
  S04Architecture,
  S05GpuCluster,
  S06Pretraining,
  S07PostTraining,
  S08Reinforcement,
  S09Distillation,
  S10Evaluation,
  S11Compression,
  S12Inference,
  S13Deployment,
  S14Improvement,
]
