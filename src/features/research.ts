/**
 * Research overviews. The summaries are original introductions; every link points to a
 * real publication or standard (checked in December 2026).
 */
export interface Reference {
  cite: string;
  url: string;
}

export interface Topic {
  id: string;
  title: string;
  group: 'Hardware' | 'Protocols and theory' | 'Applications';
  principle: string;
  strengths: string;
  challenges: string;
  refs: Reference[];
}

const arxiv = (id: string) => `https://arxiv.org/abs/${id}`;

export const TOPICS: Topic[] = [
  {
    id: 'superconducting', title: 'Superconducting qubits', group: 'Hardware',
    principle: 'Electrical circuits with Josephson junctions, cooled to millikelvin temperatures, behave as artificial atoms (the transmon is the common design). Microwave pulses drive gates and resonators read them out.',
    strengths: 'Fast gates (tens of nanoseconds) and fabrication based on chip lithography.',
    challenges: 'Coherence is limited, wiring and cryogenics scale with qubit count, and qubits usually couple only to neighbours.',
    refs: [{ cite: 'P. Krantz et al., “A quantum engineer’s guide to superconducting qubits”, Appl. Phys. Rev. 6, 021318 (2019)', url: arxiv('1904.06560') }],
  },
  {
    id: 'trapped-ions', title: 'Trapped-ion computers', group: 'Hardware',
    principle: 'Individual ions are held by electromagnetic fields. Internal states form the qubit, and shared motion mediates entangling gates driven by lasers or microwaves.',
    strengths: 'Identical qubits, long coherence, high gate fidelity and flexible connectivity within a chain.',
    challenges: 'Slower gates, and scaling needs ion shuttling or photonic links between modules.',
    refs: [{ cite: 'C. D. Bruzewicz et al., “Trapped-ion quantum computing: progress and challenges”, Appl. Phys. Rev. 6, 021314 (2019)', url: arxiv('1904.04178') }],
  },
  {
    id: 'photonic', title: 'Photonic quantum computing', group: 'Hardware',
    principle: 'Qubits are encoded in properties of light. Linear optics with single-photon sources, detectors and feed-forward can in principle give universal computation.',
    strengths: 'Low decoherence, room-temperature optics and a natural fit with communication.',
    challenges: 'Photons barely interact, so entangling operations are probabilistic, and optical loss is the dominant error.',
    refs: [{ cite: 'E. Knill, R. Laflamme, G. J. Milburn, “A scheme for efficient quantum computation with linear optics”, Nature 409, 46 (2001)', url: 'https://www.nature.com/articles/35051009' }],
  },
  {
    id: 'neutral-atoms', title: 'Neutral atoms', group: 'Hardware',
    principle: 'Atoms held in optical tweezers are excited to Rydberg states, whose strong interactions produce entangling gates. Tweezers can rearrange atoms during a computation.',
    strengths: 'Large arrays and reconfigurable connectivity.',
    challenges: 'Atom loss, laser noise and comparatively slow readout.',
    refs: [
      { cite: 'M. Saffman, T. G. Walker, K. Mølmer, “Quantum information with Rydberg atoms”, Rev. Mod. Phys. 82, 2313 (2010)', url: arxiv('0909.4777') },
      { cite: 'D. Bluvstein et al., “Logical quantum processor based on reconfigurable atom arrays”, Nature 626, 58 (2024)', url: arxiv('2312.03982') },
    ],
  },
  {
    id: 'communication', title: 'Quantum communication', group: 'Protocols and theory',
    principle: 'Entanglement distributed between distant nodes supports teleportation of states and new networking tasks. Repeaters are needed because quantum states cannot be copied and amplified.',
    strengths: 'Enables tasks impossible with classical links alone.',
    challenges: 'Loss in fibre, quantum memories and practical repeaters.',
    refs: [{ cite: 'H. J. Kimble, “The quantum internet”, Nature 453, 1023 (2008)', url: arxiv('0806.4195') }],
  },
  {
    id: 'cryptography', title: 'Quantum cryptography', group: 'Protocols and theory',
    principle: 'Quantum key distribution uses measurement disturbance to detect eavesdropping. Separately, Shor’s algorithm threatens RSA and elliptic-curve systems, which motivates classical post-quantum cryptography.',
    strengths: 'QKD security rests on physics rather than computational hardness.',
    challenges: 'QKD needs authenticated classical channels and special hardware; real implementations have side channels.',
    refs: [
      { cite: 'P. W. Shor, “Polynomial-time algorithms for prime factorization and discrete logarithms on a quantum computer”', url: arxiv('quant-ph/9508027') },
      { cite: 'NIST FIPS 203, Module-Lattice-Based Key-Encapsulation Mechanism Standard (2024)', url: 'https://csrc.nist.gov/pubs/fips/203/final' },
    ],
  },
  {
    id: 'error-correction', title: 'Quantum error correction', group: 'Protocols and theory',
    principle: 'One logical qubit is spread across many physical qubits. Repeated parity measurements locate errors without reading the protected information.',
    strengths: 'Below a threshold error rate, larger codes suppress logical errors further.',
    challenges: 'Large qubit overhead and fast classical decoding.',
    refs: [
      { cite: 'A. G. Fowler et al., “Surface codes: towards practical large-scale quantum computation”, Phys. Rev. A 86, 032324 (2012)', url: arxiv('1208.0928') },
      { cite: 'Google Quantum AI and Collaborators, “Quantum error correction below the surface code threshold” (2024)', url: arxiv('2408.13687') },
    ],
  },
  {
    id: 'machine-learning', title: 'Quantum machine learning', group: 'Applications',
    principle: 'Parameterised quantum circuits are trained by a classical optimiser, or quantum routines are used inside learning pipelines.',
    strengths: 'An active testbed for near-term devices, especially with quantum data.',
    challenges: 'Training landscapes can become flat (barren plateaus), data loading is costly, and a practical advantage on classical data is not established.',
    refs: [
      { cite: 'M. Cerezo et al., “Variational quantum algorithms”, Nat. Rev. Phys. 3, 625 (2021)', url: arxiv('2012.09265') },
      { cite: 'J. R. McClean et al., “Barren plateaus in quantum neural network training landscapes”, Nat. Commun. 9, 4812 (2018)', url: arxiv('1803.11173') },
    ],
  },
  {
    id: 'sensing', title: 'Quantum sensing', group: 'Applications',
    principle: 'The sensitivity of quantum states to their environment is used to measure fields, time, rotation or acceleration. Atomic clocks and magnetometers are examples.',
    strengths: 'Useful today, with very high precision and spatial resolution.',
    challenges: 'Separating the wanted signal from noise, and engineering robust field devices.',
    refs: [{ cite: 'C. L. Degen, F. Reinhard, P. Cappellaro, “Quantum sensing”, Rev. Mod. Phys. 89, 035002 (2017)', url: arxiv('1611.02427') }],
  },
  {
    id: 'random-numbers', title: 'Quantum random number generation', group: 'Applications',
    principle: 'Randomness is drawn from intrinsically random quantum events, such as photon detection or vacuum fluctuations. (The samplers in Q-LAB are ordinary pseudo-random generators, not this.)',
    strengths: 'Unpredictability grounded in physics.',
    challenges: 'Certifying that the output is not influenced by device flaws; post-processing is required.',
    refs: [{ cite: 'M. Herrero-Collantes, J. C. Garcia-Escartin, “Quantum random number generators”, Rev. Mod. Phys. 89, 015004 (2017)', url: arxiv('1604.03304') }],
  },
];

export const OVERVIEW_REF: Reference = {
  cite: 'J. Preskill, “Quantum computing in the NISQ era and beyond”, Quantum 2, 79 (2018)',
  url: arxiv('1801.00862'),
};
