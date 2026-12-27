import { amplitudeDamping, applyKraus, densityFromState, phaseDamping } from '../../quantum/density';
import type { State } from '../../quantum/state';

/** Populations decay with T1 and coherences with T2 (requires T2 ≤ 2·T1). */
export function relax(state: State, t: number, T1: number, T2: number) {
  const gamma = 1 - Math.exp(-t / T1);
  const lambda = 1 - Math.exp(-2 * t * (1 / T2 - 1 / (2 * T1)));
  return applyKraus(applyKraus(densityFromState(state), amplitudeDamping(gamma)), phaseDamping(lambda));
}
