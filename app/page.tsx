'use client';

import { AlertTriangle, BarChart3, Bolt, Play, ShieldAlert, Workflow } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Bus, Line, LoadFlowResult } from '@/lib/grid-types';
import { runGaussSeidelLoadFlow } from '@/lib/gaussSeidel';
import { NetworkVisualizer } from '@/components/NetworkVisualizer';

const defaultBuses: Bus[] = [
  { id: 'bus-1', name: 'Slack Bus', type: 'Slack', voltageMag: 1.0, voltageAngle: 0, pDemand: 0, qDemand: 0, pGen: 1.5 },
  { id: 'bus-2', name: 'Load Bus 2', type: 'PQ', voltageMag: 1.0, voltageAngle: 0, pDemand: 0.9, qDemand: 0.3, pGen: 0 },
  { id: 'bus-3', name: 'Load Bus 3', type: 'PQ', voltageMag: 1.0, voltageAngle: 0, pDemand: 0.6, qDemand: 0.2, pGen: 0 },
];

const defaultLines: Line[] = [
  { id: 'line-1', fromBus: 'bus-1', toBus: 'bus-2', resistance: 0.02, reactance: 0.06 },
  { id: 'line-2', fromBus: 'bus-2', toBus: 'bus-3', resistance: 0.025, reactance: 0.075 },
  { id: 'line-3', fromBus: 'bus-1', toBus: 'bus-3', resistance: 0.03, reactance: 0.09 },
];

function formatPu(value: number) {
  return value.toFixed(3);
}

function statusTone(result?: LoadFlowResult) {
  if (!result) return 'text-slate-300';
  return result.success ? 'text-lime-300' : 'text-rose-300';
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

type BusFormState = {
  name: string;
  type: Bus['type'];
  voltageMag: string;
  voltageAngle: string;
  pDemand: string;
  qDemand: string;
  pGen: string;
};

type LineFormState = {
  fromBus: string;
  toBus: string;
  resistance: string;
  reactance: string;
};

export default function HomePage() {
  const [buses, setBuses] = useState<Bus[]>(defaultBuses);
  const [lines, setLines] = useState<Line[]>(defaultLines);
  const [simulation, setSimulation] = useState<LoadFlowResult | null>(() => runGaussSeidelLoadFlow(defaultBuses, defaultLines));
  const [gridStatus, setGridStatus] = useState<string>('Default 3-bus grid loaded.');
  const [busForm, setBusForm] = useState<BusFormState>({
    name: 'New Bus',
    type: 'PQ',
    voltageMag: '1.000',
    voltageAngle: '0',
    pDemand: '0.000',
    qDemand: '0.000',
    pGen: '0.000',
  });
  const [lineForm, setLineForm] = useState<LineFormState>({
    fromBus: defaultBuses[0].id,
    toBus: defaultBuses[1].id,
    resistance: '0.020',
    reactance: '0.060',
  });

  const activeBuses = simulation?.updatedBuses ?? buses;

  const criticalBus = useMemo(() => {
    if (!simulation) return null;
    return simulation.updatedBuses.find((bus) => bus.voltageMag < 0.95 || bus.voltageMag > 1.05) ?? null;
  }, [simulation]);

  const runSimulation = () => {
    const result = runGaussSeidelLoadFlow(buses, lines);
    setSimulation(result);
    setGridStatus(`Solver ran: ${result.message}`);
  };

  const addBus = () => {
    setSimulation(null);

    const nextBus: Bus = {
      id: createId('bus'),
      name: busForm.name.trim() || `Bus ${buses.length + 1}`,
      type: busForm.type,
      voltageMag: Number(busForm.voltageMag),
      voltageAngle: Number(busForm.voltageAngle),
      pDemand: Number(busForm.pDemand),
      qDemand: Number(busForm.qDemand),
      pGen: Number(busForm.pGen),
    };

    setBuses((current) => [...current, nextBus]);
    setGridStatus(`Bus added: ${nextBus.name}`);
    setBusForm({
      name: 'New Bus',
      type: 'PQ',
      voltageMag: '1.000',
      voltageAngle: '0',
      pDemand: '0.000',
      qDemand: '0.000',
      pGen: '0.000',
    });
  };

  const addLine = () => {
    if (lineForm.fromBus === lineForm.toBus) return;

    setSimulation(null);

    const nextLine: Line = {
      id: createId('line'),
      fromBus: lineForm.fromBus,
      toBus: lineForm.toBus,
      resistance: Number(lineForm.resistance),
      reactance: Number(lineForm.reactance),
    };

    setLines((current) => [...current, nextLine]);
    setGridStatus(`Line added: ${nextLine.fromBus} → ${nextLine.toBus}`);
    setLineForm({
      fromBus: lineForm.fromBus,
      toBus: lineForm.toBus,
      resistance: '0.020',
      reactance: '0.060',
    });
  };

  return (
    <main className="min-h-screen bg-[#050816] text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="mb-6 rounded-3xl border border-cyan-400/20 bg-slate-950/80 px-6 py-5 shadow-glow backdrop-blur-xl">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
                <Bolt className="h-4 w-4" /> GridCrafter Control Deck
              </div>
              <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
                Power System Load Flow Simulator
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-400 sm:text-base">
                Build the grid, run the solver, and keep the voltage profile inside the safe operating band.
              </p>
            </div>
            <button
              onClick={runSimulation}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:scale-[1.01]"
            >
              <Play className="h-4 w-4" /> Run Solver
            </button>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_1.35fr_1fr]">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5 shadow-glow backdrop-blur-md">
            <div className="mb-4 flex items-center gap-2 text-cyan-300">
              <Workflow className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Grid Setup Panel</h2>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/10 px-4 py-3 text-sm text-cyan-100">
                {gridStatus}
              </div>

              <form
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  addBus();
                }}
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Add Bus
                  </h3>
                  <button
                    type="submit"
                    className="rounded-xl border border-cyan-400/30 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:bg-cyan-400/20"
                  >
                    Add Bus
                  </button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Name</span>
                    <input
                      value={busForm.name}
                      onChange={(event) => setBusForm((current) => ({ ...current, name: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none ring-0 placeholder:text-slate-500 focus:border-cyan-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Type</span>
                    <select
                      value={busForm.type}
                      onChange={(event) => setBusForm((current) => ({ ...current, type: event.target.value as Bus['type'] }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    >
                      <option value="Slack">Slack</option>
                      <option value="PQ">PQ</option>
                      <option value="PV">PV</option>
                    </select>
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Voltage Mag</span>
                    <input
                      type="number"
                      step="0.001"
                      value={busForm.voltageMag}
                      onChange={(event) => setBusForm((current) => ({ ...current, voltageMag: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Voltage Angle</span>
                    <input
                      type="number"
                      step="0.1"
                      value={busForm.voltageAngle}
                      onChange={(event) => setBusForm((current) => ({ ...current, voltageAngle: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>P Demand</span>
                    <input
                      type="number"
                      step="0.001"
                      value={busForm.pDemand}
                      onChange={(event) => setBusForm((current) => ({ ...current, pDemand: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Q Demand</span>
                    <input
                      type="number"
                      step="0.001"
                      value={busForm.qDemand}
                      onChange={(event) => setBusForm((current) => ({ ...current, qDemand: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400 md:col-span-2">
                    <span>P Generation</span>
                    <input
                      type="number"
                      step="0.001"
                      value={busForm.pGen}
                      onChange={(event) => setBusForm((current) => ({ ...current, pGen: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-400/40"
                    />
                  </label>
                </div>
              </form>

              <form
                className="rounded-2xl border border-white/10 bg-white/5 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  addLine();
                }}
              >
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                    Add Transmission Line
                  </h3>
                  <button
                    type="submit"
                    className="rounded-xl border border-pink-400/30 bg-pink-400/10 px-3 py-2 text-xs font-semibold text-pink-200 transition hover:bg-pink-400/20"
                  >
                    Add Line
                  </button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>From Bus</span>
                    <select
                      value={lineForm.fromBus}
                      onChange={(event) => setLineForm((current) => ({ ...current, fromBus: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-pink-400/40"
                    >
                      {buses.map((bus) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>To Bus</span>
                    <select
                      value={lineForm.toBus}
                      onChange={(event) => setLineForm((current) => ({ ...current, toBus: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-pink-400/40"
                    >
                      {buses.map((bus) => (
                        <option key={bus.id} value={bus.id}>
                          {bus.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Resistance R</span>
                    <input
                      type="number"
                      step="0.001"
                      value={lineForm.resistance}
                      onChange={(event) => setLineForm((current) => ({ ...current, resistance: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-pink-400/40"
                    />
                  </label>
                  <label className="space-y-2 text-xs text-slate-400">
                    <span>Reactance X</span>
                    <input
                      type="number"
                      step="0.001"
                      value={lineForm.reactance}
                      onChange={(event) => setLineForm((current) => ({ ...current, reactance: event.target.value }))}
                      className="w-full rounded-xl border border-white/10 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 outline-none focus:border-pink-400/40"
                    />
                  </label>
                </div>
              </form>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Buses
                </h3>
                <div className="space-y-2">
                  {buses.map((bus) => (
                    <div key={bus.id} className="rounded-xl border border-white/10 bg-slate-900/80 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-100">{bus.name}</p>
                          <p className="text-xs text-slate-400">{bus.type} bus</p>
                        </div>
                        <div className="text-right text-xs text-slate-300">
                          <p>V: {formatPu(bus.voltageMag)} pu</p>
                          <p>∠: {bus.voltageAngle.toFixed(1)}°</p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs text-slate-400">
                        <span>Pd {bus.pDemand.toFixed(2)}</span>
                        <span>Qd {bus.qDemand.toFixed(2)}</span>
                        <span>Pg {bus.pGen.toFixed(2)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Transmission Lines
                </h3>
                <div className="space-y-2">
                  {lines.map((line) => (
                    <div key={line.id} className="rounded-xl border border-white/10 bg-slate-900/80 p-3 text-sm text-slate-300">
                      <div className="flex items-center justify-between">
                        <span>{line.fromBus} → {line.toBus}</span>
                        <span className="text-cyan-300">R {line.resistance.toFixed(3)} | X {line.reactance.toFixed(3)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <NetworkVisualizer buses={buses} lines={lines} simulation={simulation} />

          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-5 shadow-glow backdrop-blur-md">
            <div className="mb-4 flex items-center gap-2 text-lime-300">
              <BarChart3 className="h-5 w-5" />
              <h2 className="text-lg font-semibold">Simulation Results</h2>
            </div>

            <div className={`rounded-2xl border p-4 ${simulation?.success ? 'border-lime-400/30 bg-lime-500/10' : 'border-white/10 bg-white/5'}`}>
              <div className={`text-sm font-semibold uppercase tracking-[0.2em] ${statusTone(simulation ?? undefined)}`}>
                {simulation ? (simulation.success ? 'System Stable' : 'System Under Stress') : 'Awaiting Solver Run'}
              </div>
              <p className="mt-2 text-sm text-slate-300">
                {simulation ? simulation.message : 'Run the load flow to calculate voltages, losses, and stability status.'}
              </p>
              {simulation && (
                <div className="mt-4 grid gap-3 text-sm text-slate-200">
                  <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3">Iterations: {simulation.iterations}</div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3">Total Losses: {simulation.totalLosses.toFixed(4)} pu</div>
                  <div className="rounded-xl border border-white/10 bg-slate-900/80 p-3">Efficiency Score: {simulation.efficiencyScore.toFixed(1)}</div>
                </div>
              )}
            </div>

              {simulation && simulation.lineFlows.length > 0 && (
                <div className="mt-4 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
                  <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Line Flows</h3>
                  <div className="space-y-2 text-sm text-slate-300">
                    {simulation.lineFlows.map((flow) => (
                      <div key={flow.id} className="rounded-xl border border-white/10 bg-white/5 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <span>{flow.fromBus} → {flow.toBus}</span>
                          <span className="text-cyan-300">I {flow.current.toFixed(3)} | Loss {flow.loss.toFixed(4)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {criticalBus && (
              <div className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 p-4 text-rose-100">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldAlert className="h-5 w-5" /> BLACKOUT IMMINENT
                </div>
                <p className="mt-2 text-sm">
                  {criticalBus.name} voltage at {criticalBus.voltageMag.toFixed(2)} pu. Add reactive support or upgrade lines!
                </p>
              </div>
            )}

            {!criticalBus && simulation?.success && (
              <div className="mt-4 rounded-2xl border border-lime-400/30 bg-lime-500/10 p-4 text-lime-100">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-5 w-5" /> GRID STABLE
                </div>
                <p className="mt-2 text-sm">Voltage levels are inside the safe 0.95 to 1.05 pu band.</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
