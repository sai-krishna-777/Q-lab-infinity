/** Original lesson text and knowledge checks for the Fundamentals laboratory. */
import type { Question } from '../../types';

export type Level = 'beginner' | 'intermediate' | 'advanced';
export const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];

export interface Lesson {
  id: string;
  title: string;
  text: Record<Level, string[]>;
  math: string[];
  experiment: string;
  relevance: string;
  quiz: Question[];
}

const tex = String.raw;

export const PATHS: { title: string; blurb: string; lessons: string[] }[] = [
  { title: '1 · Foundations', blurb: 'Start here. No linear algebra needed at beginner level.', lessons: ['bits-qubits', 'superposition', 'measurement', 'bloch-sphere'] },
  { title: '2 · Formalism', blurb: 'The notation and rules used in every textbook.', lessons: ['dirac-notation', 'amplitudes', 'normalization', 'state-representation'] },
  { title: '3 · Quantum behaviour', blurb: 'What makes quantum computing different, and what destroys it.', lessons: ['interference', 'entanglement', 'decoherence'] },
];

export const LESSONS: Lesson[] = [
  {
    id: 'bits-qubits',
    title: 'Classical bits versus qubits',
    text: {
      beginner: [
        'A classical bit is a switch: it is either 0 or 1, and you can look at it as often as you like without changing it.',
        'A qubit can be prepared in a blend of 0 and 1. When you look, you still get just one bit, 0 or 1, with odds set by the blend.',
      ],
      intermediate: [
        'A qubit state is a unit vector α|0⟩ + β|1⟩ in a two-dimensional complex vector space. The numbers α and β are amplitudes, not probabilities.',
        'Although two complex numbers describe a qubit, one measurement yields only one bit. Holevo’s theorem limits the classical information retrievable from n qubits (without prior entanglement) to n bits.',
      ],
      advanced: [
        'After removing normalisation and global phase, a pure qubit state has two real parameters: the space of pure states is the complex projective line CP¹, which is a sphere.',
        'An n-qubit pure state has 2ⁿ amplitudes. This is why exact simulation becomes infeasible, but it does not mean a quantum computer reads out 2ⁿ answers: algorithms must use interference to concentrate probability on useful outcomes.',
      ],
    },
    math: [tex`\text{bit}\in\{0,1\}\qquad\text{qubit: }|\psi\rangle=\alpha|0\rangle+\beta|1\rangle,\quad|\alpha|^2+|\beta|^2=1`],
    experiment: 'Set the qubit angle so that P(1) is about 25%, then sample it 100 times. Compare with the classical bit, which always reads the same.',
    relevance: 'Physical qubits include superconducting circuits, trapped ions, neutral atoms, photons and electron spins.',
    quiz: [
      { q: 'What does measuring one qubit in the computational basis give?', options: ['Both amplitudes', 'A single classical bit', 'A point on a sphere', 'Infinitely many bits'], answer: 1, why: 'One measurement returns 0 or 1. The amplitudes only show up in statistics over many preparations.' },
      { q: 'α = 0.6. Which β gives a valid state?', options: ['0.4', '0.6', '0.8', '1.0'], answer: 2, why: '0.6² + 0.8² = 0.36 + 0.64 = 1.' },
      { q: 'How many complex amplitudes describe a general 10-qubit pure state?', options: ['10', '20', '1024', '100'], answer: 2, why: '2¹⁰ = 1024.' },
    ],
  },
  {
    id: 'superposition',
    title: 'Quantum superposition',
    text: {
      beginner: [
        'Superposition means a qubit can be set up so that both outcomes are possible before measurement. A fair example is |+⟩, which gives 0 or 1 half the time each.',
        'It is not the same as a hidden coin that has already landed: a second Hadamard gate brings |+⟩ back to a certain 0. A hidden coin could not do that.',
      ],
      intermediate: [
        'Any normalised linear combination of states is itself a state. Superposition is basis-dependent: |+⟩ is a superposition in the Z basis but a single basis state in the X basis.',
        'The relative phase between the terms matters. |+⟩ and |−⟩ have identical Z-basis statistics yet are perfectly distinguishable in the X basis.',
      ],
      advanced: [
        'Superposition follows from the linearity of the Schrödinger equation. The observable difference between a superposition and a classical mixture lies in the off-diagonal elements (coherences) of the density matrix.',
        'For |+⟩ the density matrix has all entries ½, while the 50/50 mixture has zero off-diagonals. A Hadamard maps the first to |0⟩⟨0| and leaves the second unchanged.',
      ],
    },
    math: [tex`H|0\rangle=|+\rangle=\tfrac{1}{\sqrt2}(|0\rangle+|1\rangle),\qquad H|+\rangle=|0\rangle`],
    experiment: 'Press H once and note the probabilities. Press H again. Then try Z between the two H gates and explain the difference.',
    relevance: 'Algorithms begin by putting a register in superposition, then use phases and interference to extract structure.',
    quiz: [
      { q: 'What is H applied twice to |0⟩?', options: ['|0⟩', '|1⟩', '|+⟩', 'A random bit'], answer: 0, why: 'H is its own inverse.' },
      { q: 'Which measurement distinguishes |+⟩ from |−⟩ with certainty?', options: ['Z basis', 'X basis', 'None', 'Measuring twice in Z'], answer: 1, why: 'They are the two X-basis states.' },
      { q: 'What separates a superposition from a 50/50 mixture in the density matrix?', options: ['The diagonal', 'The trace', 'The off-diagonal coherences', 'The dimension'], answer: 2, why: 'Both have diagonal (½, ½); only the superposition has non-zero coherences.' },
    ],
  },
  {
    id: 'measurement',
    title: 'Quantum measurement',
    text: {
      beginner: [
        'Measuring asks the qubit a yes-or-no question. The answer is random, with probabilities set by the state.',
        'The measurement also changes the state: ask the same question again immediately and you get the same answer.',
      ],
      intermediate: [
        'The Born rule gives P(m) = |⟨m|ψ⟩|² for a measurement in the orthonormal basis {|m⟩}. Afterwards the state is |m⟩.',
        'Any axis of the Bloch sphere defines a basis. In practice hardware measures Z, so other bases are reached by rotating first (H for X).',
      ],
      advanced: [
        'A projective measurement is a set of orthogonal projectors Pₘ summing to I, with P(m) = Tr(Pₘρ) and post-state PₘρPₘ / P(m). More general measurements are POVMs.',
        'Why one definite outcome appears is the subject of interpretations of quantum mechanics. They agree on these predicted statistics.',
      ],
    },
    math: [tex`P(m)=|\langle m|\psi\rangle|^2,\qquad|\psi\rangle\mapsto\frac{P_m|\psi\rangle}{\sqrt{P(m)}},\qquad\sum_mP_m=I`],
    experiment: 'Measure the prepared qubit several times without preparing it again, then prepare it again and repeat. What changes?',
    relevance: 'Every quantum computation ends in measurement, and error correction repeatedly measures helper qubits mid-circuit.',
    quiz: [
      { q: 'You measure a qubit and get 1. You measure again in the same basis. You get:', options: ['0', '1', 'Either, 50/50', 'Nothing'], answer: 1, why: 'The state collapsed to |1⟩.' },
      { q: 'For √0.9|0⟩ + √0.1|1⟩, P(1) is:', options: ['0.1', '0.316', '0.9', '0.5'], answer: 0, why: 'Square the magnitude of the amplitude.' },
      { q: 'How is an X-basis measurement done on Z-only hardware?', options: ['Apply Z first', 'Apply H, then measure Z', 'Measure twice', 'It is impossible'], answer: 1, why: 'H maps |+⟩, |−⟩ to |0⟩, |1⟩.' },
    ],
  },
  {
    id: 'entanglement',
    title: 'Quantum entanglement',
    text: {
      beginner: [
        'Two entangled qubits share one joint state. Each looks random by itself, but their results are linked.',
        'For the Bell state |Φ+⟩ the two always agree in the standard basis: 00 or 11. The link cannot be used to send messages.',
      ],
      intermediate: [
        'A state is entangled when it cannot be written as |a⟩⊗|b⟩. H followed by CNOT turns |00⟩ into |Φ+⟩.',
        '|Φ+⟩ also agrees in the X basis. A classical 50/50 choice between 00 and 11 would give uncorrelated X results.',
      ],
      advanced: [
        'For a pure bipartite state the Schmidt decomposition shows that both reduced states share the same non-zero eigenvalues; their entropy quantifies the entanglement.',
        'CHSH combinations of correlations reach 2√2, beyond the bound of 2 obeyed by any local hidden-variable theory. Loophole-free experiments have observed such violations.',
      ],
    },
    math: [tex`|\Phi^+\rangle=\tfrac{1}{\sqrt2}(|00\rangle+|11\rangle)\neq|a\rangle\otimes|b\rangle`, tex`S(\rho_A)=-\mathrm{Tr}\,\rho_A\log_2\rho_A=1`],
    experiment: 'Sample the Bell pair and a classical 50/50 mixture of 00 and 11, first in Z and then in X. Which one stays correlated in both?',
    relevance: 'Entanglement is a resource for teleportation, entanglement-based key distribution, sensing and error correction.',
    quiz: [
      { q: 'In |Φ+⟩, what does one qubit alone look like?', options: ['Always 0', 'A 50/50 random bit', 'Always 1', 'The state |+⟩'], answer: 1, why: 'Its reduced state is I/2, unlike the pure state |+⟩.' },
      { q: 'Can Alice send Bob a message using only shared entanglement?', options: ['Yes, instantly', 'Yes, but slowly', 'No', 'Only in the X basis'], answer: 2, why: 'Bob’s local statistics do not depend on what Alice does (no-signalling).' },
      { q: 'Which is a product state?', options: ['(|00⟩+|11⟩)/√2', '(|01⟩−|10⟩)/√2', '(|00⟩+|01⟩)/√2', '(|00⟩+|01⟩+|10⟩−|11⟩)/2'], answer: 2, why: 'It equals |0⟩⊗|+⟩.' },
    ],
  },
  {
    id: 'interference',
    title: 'Quantum interference',
    text: {
      beginner: [
        'Amplitudes can add up or cancel out, like waves. This lets some outcomes become more likely and others vanish.',
        'In the H → phase → H experiment, changing the phase steers the result smoothly from always 0 to always 1.',
      ],
      intermediate: [
        'When two computational paths lead to the same outcome, you add their amplitudes before squaring. The cross term is the interference.',
        'For H·P(φ)·H applied to |0⟩ the probability of 0 is cos²(φ/2).',
      ],
      advanced: [
        'This circuit is a single-qubit Mach–Zehnder interferometer. Phase estimation generalises it: controlled powers of a unitary imprint phases that an inverse QFT reads out.',
        'If any record of the path exists elsewhere (entanglement with an environment), the cross term is suppressed by the overlap of the environment states.',
      ],
    },
    math: [tex`P=|a_1+a_2|^2=|a_1|^2+|a_2|^2+2\,\mathrm{Re}(a_1^*a_2)`, tex`P(0)=\cos^2\tfrac{\varphi}{2}`],
    experiment: 'Find the phase at which outcome 0 never occurs. Then find the phase that gives 75% zeros.',
    relevance: 'Grover, Shor and Deutsch–Jozsa all work by arranging for wrong answers to cancel. Interferometers also measure tiny distances.',
    quiz: [
      { q: 'What do you add first when two paths reach the same outcome?', options: ['Probabilities', 'Amplitudes', 'Angles', 'Nothing'], answer: 1, why: 'Add amplitudes, then take the squared magnitude.' },
      { q: 'In H·P(π)·H|0⟩ the result is:', options: ['always 0', 'always 1', '50/50', '75% 0'], answer: 1, why: 'P(π) = Z, and HZH = X.' },
      { q: 'What destroys the interference?', options: ['A global phase', 'Which-path information leaking out', 'Using H twice', 'Normalisation'], answer: 1, why: 'Orthogonal environment states remove the cross term.' },
    ],
  },
  {
    id: 'decoherence',
    title: 'Quantum decoherence',
    text: {
      beginner: [
        'Qubits are delicate. Contact with their surroundings gradually turns a quantum blend into an ordinary random coin, or lets an excited qubit relax to 0.',
        'Engineers race against this clock: all gates must finish before the information fades.',
      ],
      intermediate: [
        'T1 is the energy-relaxation time (|1⟩ decays to |0⟩). T2 is the coherence time (the off-diagonal terms decay). They always satisfy T2 ≤ 2·T1.',
        'On the Bloch sphere the state vector shrinks into the interior: the state becomes mixed.',
      ],
      advanced: [
        'Open-system evolution is described by completely positive, trace-preserving maps, written with Kraus operators. Memoryless noise leads to the Lindblad master equation.',
        'This lab composes amplitude damping with phase damping so that populations decay as e^(−t/T1) and coherences as e^(−t/T2). Real devices can show non-exponential and correlated noise.',
      ],
    },
    math: [tex`\rho_{11}(t)=\rho_{11}(0)\,e^{-t/T_1},\qquad\rho_{01}(t)=\rho_{01}(0)\,e^{-t/T_2}`, tex`\tfrac{1}{T_2}=\tfrac{1}{2T_1}+\tfrac{1}{T_\varphi}`],
    experiment: 'Start in |+⟩ and make T2 much shorter than T1. Watch the arrow shrink sideways long before it drifts towards |0⟩.',
    relevance: 'Decoherence sets how deep a circuit can be on real hardware and is why quantum error correction exists.',
    quiz: [
      { q: 'What happens to a pure state’s Bloch vector under noise?', options: ['It grows', 'It shrinks inside the sphere', 'It only rotates', 'Nothing'], answer: 1, why: 'Mixed states have |r| < 1.' },
      { q: 'T1 describes:', options: ['Energy relaxation', 'Gate duration', 'Readout error', 'Clock speed'], answer: 0, why: 'It is the decay time of the excited-state population.' },
      { q: 'If T1 = 100 µs, the largest possible T2 is:', options: ['50 µs', '100 µs', '200 µs', 'Unlimited'], answer: 2, why: 'T2 ≤ 2·T1.' },
    ],
  },
  {
    id: 'state-representation',
    title: 'Quantum state representation',
    text: {
      beginner: [
        'A state can be written as a list of numbers (a vector), in bracket notation, or drawn on a sphere. All three say the same thing.',
      ],
      intermediate: [
        '|0⟩ is the column (1,0) and |1⟩ is (0,1). Multiplying the whole state by a phase e^(iγ) changes nothing measurable.',
        'For several qubits the basis states are bit strings, and the vector has 2ⁿ entries. Q-LAB writes qubit 0 as the leftmost bit; Qiskit writes it rightmost.',
      ],
      advanced: [
        'Physically, states are rays in Hilbert space. The density operator ρ = |ψ⟩⟨ψ| removes the phase ambiguity and also covers mixed states.',
        'For one qubit ρ = (I + r·σ)/2 with |r| ≤ 1; pure states have |r| = 1.',
      ],
    },
    math: [tex`|0\rangle=\begin{pmatrix}1\\0\end{pmatrix},\ |1\rangle=\begin{pmatrix}0\\1\end{pmatrix},\qquad\rho=\tfrac12(I+\vec r\cdot\vec\sigma)`],
    experiment: 'Move the global phase slider and confirm that the amplitudes change while the probabilities and the sphere do not.',
    relevance: 'Choosing a representation is practical: statevectors for small circuits, density matrices for noise, tensor networks for some large systems.',
    quiz: [
      { q: 'Which vector is |1⟩?', options: ['(1,0)', '(0,1)', '(1,1)', '(0,0)'], answer: 1, why: 'The second basis vector.' },
      { q: '|ψ⟩ and e^(iγ)|ψ⟩ are:', options: ['Orthogonal', 'Physically identical', 'Distinguishable in X', 'Unnormalised'], answer: 1, why: 'A global phase cancels in every probability.' },
      { q: 'The Bloch vector of the maximally mixed state has length:', options: ['1', '½', '0', '√2'], answer: 2, why: 'ρ = I/2 means r = 0.' },
    ],
  },
  {
    id: 'dirac-notation',
    title: 'Dirac notation',
    text: {
      beginner: [
        '|0⟩ is read “ket zero”. It is simply a label for a state. ⟨0| is the matching “bra”.',
        'Putting them together, ⟨a|b⟩, asks how much state b overlaps state a.',
      ],
      intermediate: [
        'A ket is a column vector, a bra is its conjugate transpose. ⟨a|b⟩ is a complex number; |a⟩⟨b| is a matrix.',
        'Operators act to the right: ⟨a|U|b⟩ is the matrix element of U between the two states.',
      ],
      advanced: [
        'Bras are linear functionals on the Hilbert space. A resolution of the identity Σ|k⟩⟨k| = I lets you insert any orthonormal basis into an expression.',
        'Spectral decomposition writes a Hermitian operator as A = Σ aₖ|aₖ⟩⟨aₖ|, which defines functions such as e^(−iHt).',
      ],
    },
    math: [tex`\langle a|b\rangle=\sum_ka_k^*b_k,\qquad|a\rangle\langle b|,\qquad\sum_k|k\rangle\langle k|=I`],
    experiment: 'Find two states in the list whose inner product is zero, and two whose overlap |⟨a|b⟩|² is one half.',
    relevance: 'This is the common language of quantum papers, textbooks and library documentation.',
    quiz: [
      { q: '⟨0|1⟩ equals:', options: ['1', '0', 'i', '½'], answer: 1, why: 'Basis states are orthogonal.' },
      { q: '|0⟩⟨0| is:', options: ['A number', 'A projector (matrix)', 'A ket', 'The identity'], answer: 1, why: 'An outer product is an operator.' },
      { q: '⟨a|b⟩ compared with ⟨b|a⟩ is:', options: ['equal', 'its negative', 'its complex conjugate', 'unrelated'], answer: 2, why: 'The inner product is conjugate symmetric.' },
    ],
  },
  {
    id: 'amplitudes',
    title: 'Complex probability amplitudes',
    text: {
      beginner: [
        'An amplitude is like an arrow with a length and a direction. The chance of an outcome is the length squared.',
        'When two arrows for the same outcome point opposite ways, they cancel.',
      ],
      intermediate: [
        'Amplitudes are complex numbers r·e^(iθ). The magnitude fixes probability; relative angles control interference.',
      ],
      advanced: [
        'Complex numbers make continuous unitary evolution natural: e^(−iHt) with Hermitian H. Real-amplitude formulations exist only with extra structure, and experiments on small quantum networks have ruled out real-number versions that keep the usual rule for combining systems.',
      ],
    },
    math: [tex`\alpha=re^{i\theta},\qquad P=|\alpha|^2=r^2,\qquad|\alpha_1+\alpha_2|^2=r_1^2+r_2^2+2r_1r_2\cos(\theta_1-\theta_2)`],
    experiment: 'With equal magnitudes, find the phase differences that give total intensity 0, 2 and 4 (in units of one path).',
    relevance: 'Phase control is the core engineering task in quantum gates: microwave or laser phase sets the rotation axis.',
    quiz: [
      { q: 'The probability for amplitude i/2 is:', options: ['−¼', '¼', '½', 'i/4'], answer: 1, why: '|i/2|² = ¼.' },
      { q: 'Two equal amplitudes with phase difference π:', options: ['double', 'cancel', 'are unchanged', 'square'], answer: 1, why: 'e^(iπ) = −1.' },
      { q: 'Which phases are observable?', options: ['Only global', 'Only relative', 'Both', 'Neither'], answer: 1, why: 'Relative phases affect interference.' },
    ],
  },
  {
    id: 'normalization',
    title: 'Quantum state normalisation',
    text: {
      beginner: ['The probabilities of all outcomes must add up to 100%. A state that satisfies this is called normalised.'],
      intermediate: [
        'Divide every amplitude by the length √(Σ|α|²). Unitary gates keep that length, so a normalised state stays normalised.',
        'After a measurement the surviving part must be renormalised.',
      ],
      advanced: [
        'Unitarity, U†U = I, is exactly the condition that preserves all inner products. In numerical simulation, floating-point error slowly drifts the norm, so long runs should check it.',
      ],
    },
    math: [tex`|\psi_{\text{norm}}\rangle=\frac{|\psi\rangle}{\sqrt{\langle\psi|\psi\rangle}},\qquad\|U\psi\|=\|\psi\|`],
    experiment: 'Type any two amplitudes, for example 3 and 4i, and check the normalised probabilities.',
    relevance: 'Normalisation checks are a standard test for simulators, including this one.',
    quiz: [
      { q: 'Normalise (1, 1):', options: ['(½, ½)', '(1/√2, 1/√2)', '(1, 0)', '(2, 2)'], answer: 1, why: '½ + ½ = 1.' },
      { q: 'Which operations preserve the norm?', options: ['Any matrix', 'Unitary matrices', 'Hermitian matrices', 'Projectors'], answer: 1, why: 'Unitary gates preserve inner products.' },
      { q: 'For amplitudes (3, 4i), P(second) is:', options: ['4/7', '16/25', '4/5', '16/9'], answer: 1, why: '16 / (9 + 16).' },
    ],
  },
  {
    id: 'bloch-sphere',
    title: 'The Bloch sphere',
    text: {
      beginner: [
        'Every single-qubit pure state is a point on a sphere. North is |0⟩, south is |1⟩, and the equator holds the 50/50 states.',
        'Gates are rotations of this sphere.',
      ],
      intermediate: [
        'θ sets the probability (P(0) = cos²(θ/2)) and φ is the relative phase. The coordinates are the expectation values ⟨X⟩, ⟨Y⟩, ⟨Z⟩.',
        'Orthogonal states sit at opposite points.',
      ],
      advanced: [
        'Single-qubit unitaries form SU(2), which double-covers the rotation group SO(3): a 2π rotation multiplies the state by −1, a phase that matters when controlled.',
        'The picture does not extend simply to several qubits; reduced states of entangled qubits lie inside the sphere.',
      ],
    },
    math: [tex`|\psi\rangle=\cos\tfrac\theta2|0\rangle+e^{i\phi}\sin\tfrac\theta2|1\rangle`, tex`\vec r=(\sin\theta\cos\phi,\ \sin\theta\sin\phi,\ \cos\theta)`],
    experiment: 'Use the sliders to reach |+i⟩, then apply the idea in reverse: predict the angles of |−⟩ before clicking it.',
    relevance: 'Pulse calibration on real hardware is planned and diagnosed as rotations on this sphere.',
    quiz: [
      { q: 'Where is |1⟩?', options: ['North pole', 'South pole', 'Equator', 'Centre'], answer: 1, why: 'θ = π.' },
      { q: 'Where are states with equal P(0) and P(1)?', options: ['On the equator', 'At the poles', 'Only at |+⟩', 'Inside'], answer: 0, why: 'θ = π/2.' },
      { q: 'A 2π rotation in SU(2) gives:', options: ['+ the state', '− the state', 'the orthogonal state', 'a mixed state'], answer: 1, why: 'R(2π) = −I.' },
    ],
  },
];
