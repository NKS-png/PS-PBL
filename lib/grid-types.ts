export type BusType = 'Slack' | 'PQ' | 'PV';

export type Bus = {
  id: string;
  name: string;
  type: BusType;
  voltageMag: number;
  voltageAngle: number;
  pDemand: number;
  qDemand: number;
  pGen: number;
};

export type Line = {
  id: string;
  fromBus: string;
  toBus: string;
  resistance: number;
  reactance: number;
};

export type LoadFlowResult = {
  success: boolean;
  message: string;
  iterations: number;
  updatedBuses: Bus[];
  lineFlows: Array<{
    id: string;
    fromBus: string;
    toBus: string;
    current: number;
    loss: number;
  }>;
  totalLosses: number;
  efficiencyScore: number;
};
