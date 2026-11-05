import { ValueTransformer } from 'typeorm';

/** Guarda DECIMAL(14,2) como number redondeado a 2 decimales. */
export const decimalTransformer: ValueTransformer = {
  to: (value: number | null | undefined) =>
    value === null || value === undefined ? value : Number(value),
  from: (value: string | number | null) =>
    value === null || value === undefined ? value : Number(value),
};

export function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

/** Redondeo para cantidades de inventario (3 decimales). */
export function round3(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 1000) / 1000;
}

/** Redondeo para costos unitarios (4 decimales). */
export function round4(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;
}
