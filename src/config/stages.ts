type Vec3 = [number, number, number]

export interface StageDef {
  id: string
  title: string
  /** middle of the exhibit in station space: what the camera looks at */
  center: Vec3
  /** half width and half height that must fit on screen */
  half: [number, number]
  /** what steps 2 and 3 of the explanation point at */
  focus: [Vec3, Vec3]
}

/** Station space: the station is the origin, +Y is up and the viewer stands on +Z. */
export const STAGES: StageDef[] = [
  { id: 'data-collection', title: 'Data Collection', center: [-1, 4, -1], half: [14.5, 6.5], focus: [[-9, 4, -2], [4, 4, 0]] },
  { id: 'data-processing', title: 'Data Processing', center: [-0.4, 4.6, 0], half: [15, 6.5], focus: [[-4, 3, 0], [10, 5, 0]] },
  { id: 'tokenization', title: 'Tokenization', center: [0.2, 4, 0], half: [13.5, 6], focus: [[-4, 2, 0], [8.6, 4, 0]] },
  { id: 'architecture', title: 'Model Architecture', center: [0.3, 5.4, 0], half: [13, 7.2], focus: [[-7, 5, 0], [6, 5, 0]] },
  { id: 'gpu-cluster', title: 'GPU Infrastructure', center: [0, 3.2, 0], half: [15, 6.5], focus: [[-6.7, 1.5, 0], [7, 3.5, 1]] },
  { id: 'pretraining', title: 'Pretraining', center: [1.2, 4.4, 0], half: [14, 6.5], focus: [[9, 5, -2], [-4, 4, 0]] },
  { id: 'post-training', title: 'Fine-Tuning', center: [0.6, 5, 0], half: [14.5, 7], focus: [[-1, 4, 0], [9, 4, 1]] },
  { id: 'reinforcement', title: 'Reinforcement Learning', center: [1.8, 3.8, 0], half: [13.5, 6.5], focus: [[-1.5, 2.6, 4], [9.5, 4, 0]] },
  { id: 'distillation', title: 'Distillation', center: [0.8, 4.4, 0], half: [14.5, 6.2], focus: [[-3, 6, 1], [8, 3, 0]] },
  { id: 'evaluation', title: 'Evaluation and Safety', center: [0.3, 3.6, 0], half: [15, 6], focus: [[5, 3.6, 0], [11, 3, 0]] },
  { id: 'compression', title: 'Compression', center: [2, 3.6, 0], half: [13, 6.2], focus: [[-5, 3.7, 0], [7, 3, 0]] },
  { id: 'inference', title: 'Inference', center: [0, 5, 0], half: [14.8, 6.5], focus: [[2, 3, 0], [2, 7, -1]] },
  { id: 'deployment', title: 'Deployment', center: [0.2, 5, 0], half: [14.5, 6.6], focus: [[8.5, 7, -3], [8, 3, 0]] },
  { id: 'improvement', title: 'Continuous Improvement', center: [0, 6, -1], half: [15, 7.5], focus: [[-8, 5, 0], [7, 6, 0]] },
]

export const STAGE_COUNT = STAGES.length
