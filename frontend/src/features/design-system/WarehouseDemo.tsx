import { useState } from 'react';
import { Warehouse } from 'lucide-react';
import type { WarehouseStatus as Status } from '@/types/api';
import { Card } from '@/components/ui/Data';
import { FormField, Select, Switch } from '@/components/ui/Forms';
import {
  TemperatureDisplay,
  HumidityDisplay,
  FanStatus,
  DeviceConnectivity,
  WarehouseStatus,
  LastUpdated,
  SimulatedDataIndicator,
  RecommendationBadge,
} from '@/features/warehouse/WarehouseParts';
export function WarehouseDemo() {
  const [status, setStatus] = useState<Status>('INSPECT'),
    [online, setOnline] = useState(true);
  const empty = status === 'NO_DATA';
  return (
    <div className="warehouse-panel">
      <div className="warehouse-head">
        <div className="row">
          <Warehouse size={21} />
          <strong>West shed</strong>
        </div>
        <SimulatedDataIndicator source="simulated" />
      </div>
      <div className="stack warehouse-body">
        <div className="warehouse-controls">
          <FormField label="Reading status">
            {(a) => (
              <Select
                {...a}
                value={status}
                onChange={(e) => setStatus(e.target.value as Status)}
              >
                {(['NORMAL', 'INSPECT', 'STALE', 'NO_DATA'] as const).map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </Select>
            )}
          </FormField>
          <Switch
            label="Device connected"
            checked={online}
            onChange={(e) => setOnline(e.target.checked)}
          />
        </div>
        <div className="row">
          <WarehouseStatus status={status} />
          <DeviceConnectivity state={online ? 'online' : 'offline'} />
        </div>
        <div className="ui-grid">
          <TemperatureDisplay value={empty ? null : 28.5} />
          <HumidityDisplay value={empty ? null : 75} />
          <FanStatus on={empty ? null : true} />
        </div>
        <div className="small muted">
          Last capture ·{' '}
          <LastUpdated timestamp={empty ? null : '2026-12-29T08:00:00Z'} />
        </div>
        <Card className="row">
          <span className="small">Illustrative comparison outcomes</span>
          {(['SELL', 'HOLD', 'TIE'] as const).map((d) => (
            <RecommendationBadge key={d} decision={d} />
          ))}
        </Card>
      </div>
    </div>
  );
}
