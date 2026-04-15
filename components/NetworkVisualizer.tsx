import type { Bus, Line, LoadFlowResult } from '@/lib/grid-types';

type NodePosition = {
  x: number;
  y: number;
};

type NetworkVisualizerProps = {
  buses: Bus[];
  lines: Line[];
  simulation: LoadFlowResult | null;
};

function buildPositions(buses: Bus[]): Record<string, NodePosition> {
  const width = 900;
  const height = 560;
  const positions: Record<string, NodePosition> = {};

  if (buses.length === 0) {
    return positions;
  }

  if (buses.length === 1) {
    positions[buses[0].id] = { x: width / 2, y: height / 2 };
    return positions;
  }

  if (buses.length === 2) {
    positions[buses[0].id] = { x: width * 0.28, y: height * 0.5 };
    positions[buses[1].id] = { x: width * 0.72, y: height * 0.5 };
    return positions;
  }

  if (buses.length === 3) {
    positions[buses[0].id] = { x: width * 0.24, y: height * 0.5 };
    positions[buses[1].id] = { x: width * 0.62, y: height * 0.25 };
    positions[buses[2].id] = { x: width * 0.62, y: height * 0.75 };
    return positions;
  }

  const centerX = width / 2;
  const centerY = height / 2;
  const radius = Math.min(width, height) * 0.34;
  const angleStep = (Math.PI * 2) / buses.length;

  buses.forEach((bus, index) => {
    const angle = -Math.PI / 2 + index * angleStep;
    positions[bus.id] = {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle),
    };
  });

  return positions;
}

function voltageTone(voltage: number, busType: Bus['type']) {
  if (voltage < 0.95 || voltage > 1.05) return 'stroke-rose-300 fill-rose-400/20';
  if (busType === 'Slack') return 'stroke-cyan-300 fill-cyan-400/20';
  if (busType === 'PV') return 'stroke-lime-300 fill-lime-400/20';
  return 'stroke-cyan-200 fill-cyan-400/10';
}

function lineTone(voltageA: number, voltageB: number) {
  const average = (voltageA + voltageB) / 2;
  if (average < 0.95 || average > 1.05) return 'stroke-rose-300/80';
  return 'stroke-cyan-300/70';
}

export function NetworkVisualizer({ buses, lines, simulation }: NetworkVisualizerProps) {
  const positions = buildPositions(buses);
  const lineFlows = new Map(simulation?.lineFlows.map((flow) => [flow.id, flow]) ?? []);
  const activeBuses = simulation?.updatedBuses ?? buses;
  const busById = new Map(activeBuses.map((bus) => [bus.id, bus]));

  return (
    <div className="overflow-hidden rounded-3xl border border-cyan-400/15 bg-slate-950/80 shadow-[0_0_40px_rgba(57,246,255,0.08)]">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-300">Live Grid Map</p>
          <h3 className="mt-1 text-lg font-semibold text-white">Interactive Network Visualizer</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-cyan-200">Voltage nodes</span>
          <span className="rounded-full border border-pink-400/20 bg-pink-400/10 px-3 py-1 text-pink-200">Branch flows</span>
        </div>
      </div>

      <div className="relative bg-[radial-gradient(circle_at_top,rgba(57,246,255,0.12),transparent_40%),linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:100%_100%,32px_32px,32px_32px]">
        <svg viewBox="0 0 900 560" className="h-[520px] w-full">
          <defs>
            <filter id="nodeGlow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
                result="glow"
              />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <marker id="arrowEnd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="rgba(57,246,255,0.8)" />
            </marker>
          </defs>

          {lines.map((line) => {
            const from = positions[line.fromBus];
            const to = positions[line.toBus];
            if (!from || !to) return null;

            const fromBus = busById.get(line.fromBus) ?? buses.find((bus) => bus.id === line.fromBus);
            const toBus = busById.get(line.toBus) ?? buses.find((bus) => bus.id === line.toBus);
            const flow = lineFlows.get(line.id);
            const labelX = (from.x + to.x) / 2;
            const labelY = (from.y + to.y) / 2;

            return (
              <g key={line.id}>
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  className={lineTone(fromBus?.voltageMag ?? 1, toBus?.voltageMag ?? 1)}
                  strokeWidth="5"
                  strokeLinecap="round"
                  markerEnd="url(#arrowEnd)"
                />
                <line
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  className="stroke-cyan-100/30"
                  strokeWidth="1.5"
                  strokeDasharray="7 9"
                  strokeLinecap="round"
                />
                <g transform={`translate(${labelX}, ${labelY - 18})`}>
                  <rect x="-96" y="-18" width="192" height="38" rx="14" className="fill-slate-950/85 stroke-white/10" strokeWidth="1" />
                  <text textAnchor="middle" className="fill-slate-200" fontSize="12" fontWeight="600">
                    {line.fromBus} → {line.toBus}
                  </text>
                  <text textAnchor="middle" className="fill-cyan-300" y="14" fontSize="10">
                    R {line.resistance.toFixed(3)} | X {line.reactance.toFixed(3)}
                    {flow ? ` | I ${flow.current.toFixed(3)} | Loss ${flow.loss.toFixed(4)}` : ''}
                  </text>
                </g>
              </g>
            );
          })}

          {buses.map((bus) => {
            const position = positions[bus.id];
            if (!position) return null;

            const solvedBus = busById.get(bus.id) ?? bus;
            const tone = voltageTone(solvedBus.voltageMag, bus.type);

            return (
              <g key={bus.id} transform={`translate(${position.x}, ${position.y})`} filter="url(#nodeGlow)">
                <circle r="42" className="fill-slate-950/95 stroke-white/10" strokeWidth="2" />
                <circle r="30" className={tone} strokeWidth="3.5" />
                <circle r="20" className="fill-white/10" />
                <text textAnchor="middle" y="-52" className="fill-slate-100" fontSize="13" fontWeight="700">
                  {bus.name}
                </text>
                <text textAnchor="middle" y="-34" className="fill-slate-400" fontSize="9" letterSpacing="2">
                  {bus.type}
                </text>
                <text textAnchor="middle" y="6" className="fill-white" fontSize="14" fontWeight="700">
                  {solvedBus.voltageMag.toFixed(3)} pu
                </text>
                <text textAnchor="middle" y="24" className="fill-slate-300" fontSize="10">
                  ∠ {solvedBus.voltageAngle.toFixed(1)}°
                </text>
              </g>
            );
          })}
        </svg>

        <div className="absolute bottom-4 left-4 rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Grid Health</div>
          <div className="mt-1 text-sm text-slate-200">
            {simulation ? simulation.message : 'Awaiting simulation run'}
          </div>
        </div>

        <div className="absolute bottom-4 right-4 rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 backdrop-blur-md">
          <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-400">Legend</div>
          <div className="mt-2 grid gap-2 text-xs text-slate-300">
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(57,246,255,0.8)]" /> Normal voltage</div>
            <div className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-rose-300 shadow-[0_0_12px_rgba(251,113,133,0.8)]" /> Voltage violation</div>
          </div>
        </div>
      </div>

      <div className="grid gap-3 border-t border-white/10 p-4 sm:grid-cols-2 xl:grid-cols-3">
        {activeBuses.map((bus) => (
          <div key={bus.id} className="rounded-2xl border border-white/10 bg-white/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-white">{bus.name}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{bus.type}</p>
              </div>
              <p className="text-right text-sm font-semibold text-cyan-300">{bus.voltageMag.toFixed(3)} pu</p>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              P {bus.pGen.toFixed(2)} | Pd {bus.pDemand.toFixed(2)} | Qd {bus.qDemand.toFixed(2)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
