import type { Bus, Line, LoadFlowResult } from './grid-types';

type Complex = { re: number; im: number };

type Matrix = Complex[][];

const TOLERANCE = 0.001;
const MAX_ITERATIONS = 100;

function complex(re: number, im: number): Complex {
  return { re, im };
}

function add(a: Complex, b: Complex): Complex {
  return complex(a.re + b.re, a.im + b.im);
}

function subtract(a: Complex, b: Complex): Complex {
  return complex(a.re - b.re, a.im - b.im);
}

function multiply(a: Complex, b: Complex): Complex {
  return complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

function divide(a: Complex, b: Complex): Complex {
  const denominator = b.re * b.re + b.im * b.im || 1e-12;
  return complex((a.re * b.re + a.im * b.im) / denominator, (a.im * b.re - a.re * b.im) / denominator);
}

function conjugate(a: Complex): Complex {
  return complex(a.re, -a.im);
}

function magnitude(a: Complex): number {
  return Math.sqrt(a.re * a.re + a.im * a.im);
}

function angleDegrees(a: Complex): number {
  return (Math.atan2(a.im, a.re) * 180) / Math.PI;
}

function polar(mag: number, angleDeg: number): Complex {
  const angleRad = (angleDeg * Math.PI) / 180;
  return complex(mag * Math.cos(angleRad), mag * Math.sin(angleRad));
}

function inverseImpedance(resistance: number, reactance: number): Complex {
  const denominator = resistance * resistance + reactance * reactance || 1e-12;
  return complex(resistance / denominator, -reactance / denominator);
}

function buildYBus(buses: Bus[], lines: Line[]): Matrix {
  const size = buses.length;
  const yBus: Matrix = Array.from({ length: size }, () => Array.from({ length: size }, () => complex(0, 0)));

  lines.forEach((line) => {
    const fromIndex = buses.findIndex((bus) => bus.id === line.fromBus);
    const toIndex = buses.findIndex((bus) => bus.id === line.toBus);
    if (fromIndex === -1 || toIndex === -1) return;

    const y = inverseImpedance(line.resistance, line.reactance);
    yBus[fromIndex][fromIndex] = add(yBus[fromIndex][fromIndex], y);
    yBus[toIndex][toIndex] = add(yBus[toIndex][toIndex], y);
    yBus[fromIndex][toIndex] = subtract(yBus[fromIndex][toIndex], y);
    yBus[toIndex][fromIndex] = subtract(yBus[toIndex][fromIndex], y);
  });

  return yBus;
}

function calculateLineLosses(buses: Bus[], lines: Line[], voltages: Complex[]) {
  let totalLosses = 0;
  const flows = lines.map((line) => {
    const fromIndex = buses.findIndex((bus) => bus.id === line.fromBus);
    const toIndex = buses.findIndex((bus) => bus.id === line.toBus);
    if (fromIndex === -1 || toIndex === -1) {
      return { ...line, current: 0, loss: 0 };
    }

    const impedance = complex(line.resistance, line.reactance);
    const current = divide(subtract(voltages[fromIndex], voltages[toIndex]), impedance);
    const loss = current.re * current.re * line.resistance + current.im * current.im * line.resistance;
    totalLosses += loss;
    return { ...line, current: magnitude(current), loss };
  });

  return { totalLosses, flows };
}

export function runGaussSeidelLoadFlow(buses: Bus[], lines: Line[]): LoadFlowResult {
  const yBus = buildYBus(buses, lines);
  const voltages = buses.map((bus) => polar(bus.voltageMag, bus.voltageAngle));
  const busIndexById = new Map(buses.map((bus, index) => [bus.id, index] as const));

  let iterations = 0;
  let converged = false;

  while (iterations < MAX_ITERATIONS && !converged) {
    let maxDelta = 0;

    for (let i = 0; i < buses.length; i += 1) {
      const bus = buses[i];
      if (bus.type === 'Slack') continue;

      const yii = yBus[i][i];
      if (magnitude(yii) === 0) continue;

      const specifiedP = bus.pGen - bus.pDemand;
      const specifiedQ = bus.type === 'PQ' ? -bus.qDemand : 0;
      const specifiedPower = complex(specifiedP, specifiedQ);

      let sum = complex(0, 0);
      for (let j = 0; j < buses.length; j += 1) {
        if (j === i) continue;
        sum = add(sum, multiply(yBus[i][j], voltages[j]));
      }

      const numerator = subtract(divide(conjugate(specifiedPower), conjugate(voltages[i])), sum);
      const updatedVoltage = divide(numerator, yii);
      const delta = magnitude(subtract(updatedVoltage, voltages[i]));
      maxDelta = Math.max(maxDelta, delta);
      voltages[i] = updatedVoltage;
    }

    iterations += 1;
    converged = maxDelta < TOLERANCE;
  }

  const updatedBuses = buses.map((bus) => {
    const index = busIndexById.get(bus.id) ?? 0;
    return {
      ...bus,
      voltageMag: magnitude(voltages[index]),
      voltageAngle: angleDegrees(voltages[index]),
    };
  });

  const { totalLosses, flows } = calculateLineLosses(buses, lines, voltages);
  const anyViolation = updatedBuses.some((bus) => bus.voltageMag < 0.95 || bus.voltageMag > 1.05);
  const efficiencyScore = Math.max(0, 100 - totalLosses * 1000 - (anyViolation ? 20 : 0));

  return {
    success: converged && !anyViolation,
    message: converged
      ? anyViolation
        ? 'Converged, but one or more buses violate the safe voltage band.'
        : 'Load flow converged successfully within operating limits.'
      : 'Load flow did not fully converge within the iteration limit.',
    iterations,
    updatedBuses,
    lineFlows: flows,
    totalLosses,
    efficiencyScore,
  };
}
