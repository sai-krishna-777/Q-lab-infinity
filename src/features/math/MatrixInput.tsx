/** Editable complex matrix. Cells accept expressions such as 1/sqrt(2), -i or e^(i*pi/4). */
import { parseComplex } from '../../quantum/parser';
import type { Matrix } from '../../quantum/linalg';

export type Grid = string[][];

export const grid = (rows: number, cols: number, from: Grid = []): Grid =>
  Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => from[i]?.[j] ?? (i === j ? '1' : '0')));

/** Parsed matrix, or an error message naming the first bad cell. */
export function parseGrid(values: Grid): { matrix: Matrix } | { error: string } {
  const matrix: Matrix = [];
  for (let i = 0; i < values.length; i++) {
    const row = [];
    for (let j = 0; j < values[i]!.length; j++) {
      try {
        row.push(parseComplex(values[i]![j]!));
      } catch (e) {
        return { error: `Row ${i + 1}, column ${j + 1}: ${(e as Error).message}` };
      }
    }
    matrix.push(row);
  }
  return { matrix };
}

export function MatrixInput({ label, value, onChange }: { label: string; value: Grid; onChange: (g: Grid) => void }) {
  return (
    <div className="min-w-0">
      <p className="label">{label}</p>
      <div className="scroll-x">
        <div className="inline-grid gap-1" style={{ gridTemplateColumns: `repeat(${value[0]!.length}, minmax(3.6rem, 5.5rem))` }}>
          {value.map((row, i) => row.map((cell, j) => (
            <input key={`${i}-${j}`} className="field !px-1.5 text-center font-mono" value={cell} maxLength={60}
              aria-label={`${label} row ${i + 1} column ${j + 1}`} autoCapitalize="off" autoCorrect="off" spellCheck={false}
              onChange={(e) => onChange(value.map((r, a) => r.map((v, b) => (a === i && b === j ? e.target.value : v))))} />
          )))}
        </div>
      </div>
    </div>
  );
}
