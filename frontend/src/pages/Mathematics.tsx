import { useEffect, useState, type ComponentType } from 'react';
import { PageHeader, Tabs } from '../components/ui';
import { markVisited } from '../features/progress';
import {
  ComplexNumbers, ComplexVectors, Eigen, Fourier, HermitianUnitary, LinearAlgebra, MatrixProducts, Probability, TensorProducts,
} from '../features/math/calculators';

const TOOLS: { id: string; label: string; view: ComponentType }[] = [
  { id: 'complex', label: 'Complex numbers', view: ComplexNumbers },
  { id: 'vectors', label: 'Vectors & inner products', view: ComplexVectors },
  { id: 'matrices', label: 'Matrix multiplication', view: MatrixProducts },
  { id: 'classes', label: 'Hermitian & unitary', view: HermitianUnitary },
  { id: 'eigen', label: 'Eigenvalues', view: Eigen },
  { id: 'tensor', label: 'Tensor products', view: TensorProducts },
  { id: 'probability', label: 'Probability', view: Probability },
  { id: 'linear', label: 'Linear algebra', view: LinearAlgebra },
  { id: 'fourier', label: 'Fourier transform', view: Fourier },
];

export default function Mathematics() {
  const [tool, setTool] = useState('complex');
  const View = TOOLS.find((t) => t.id === tool)!.view;
  useEffect(() => markVisited(`math-${tool}`), [tool]);
  return (
    <>
      <PageHeader kicker="Mathematics laboratory" title="The language of quantum computing">
        Every calculator runs the same linear-algebra code as the simulator.
      </PageHeader>
      <Tabs label="Calculator" value={tool} onChange={setTool} tabs={TOOLS} />
      <View />
    </>
  );
}
