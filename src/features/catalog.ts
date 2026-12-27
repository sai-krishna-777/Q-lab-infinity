/** Lists shared by the home dashboard and the section pages. */
export type AlgorithmId = 'grover' | 'shor' | 'teleportation' | 'deutsch-jozsa' | 'qft';

export const ALGORITHMS: { id: AlgorithmId; short: string; title: string; summary: string }[] = [
  { id: 'grover', short: 'Grover', title: "Grover's search", summary: 'Amplitude amplification finds a marked item in about √N oracle calls.' },
  { id: 'shor', short: 'Shor', title: "Shor's factoring", summary: 'Factoring reduces to period finding, which the quantum Fourier transform solves.' },
  { id: 'teleportation', short: 'Teleportation', title: 'Quantum teleportation', summary: 'Move an unknown qubit state using one Bell pair and two classical bits.' },
  { id: 'deutsch-jozsa', short: 'Deutsch–Jozsa', title: 'Deutsch–Jozsa', summary: 'Decide whether a promised function is constant or balanced with a single query.' },
  { id: 'qft', short: 'QFT', title: 'Quantum Fourier transform', summary: 'The change of basis behind period finding and phase estimation.' },
];

export const EXPERIMENTS: { title: string; to: string; note: string }[] = [
  { title: 'Make a Bell pair', to: '/circuits?preset=bell', note: 'Two gates create maximal entanglement.' },
  { title: 'Break the classical bound', to: '/entanglement', note: 'Run a CHSH test and get S above 2.' },
  { title: 'Watch interference', to: '/circuits?preset=interference', note: 'Change one phase and steer the outcome.' },
  { title: 'Collapse a qubit', to: '/measurement', note: 'Measure, repeat, then switch basis.' },
  { title: 'Tunnel a wave packet', to: '/physics/tunnelling', note: 'Send a particle at a barrier.' },
  { title: 'Teleport a state', to: '/algorithms/teleportation', note: 'Follow the protocol step by step.' },
];
