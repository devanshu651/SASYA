import {
  Thermometer,
  Droplets,
  Fan,
  Wifi,
  WifiOff,
  Clock,
  CheckCircle2,
  Eye,
  MinusCircle,
  FlaskConical,
  Radio,
  ArrowUpRight,
  Pause,
  Equal,
  HelpCircle,
} from 'lucide-react';
import {
  Badge,
  MetricCard,
  StatusIndicator,
  type Tone,
} from '@/components/ui/Data';
import type {
  CompareResponse,
  Reading,
  WarehouseStatus as Status,
} from '@/types/api';
export function TemperatureDisplay({ value }: { value: number | null }) {
  return (
    <MetricCard
      icon={<Thermometer size={17} />}
      label="Temperature"
      value={value === null ? 'No reading' : value + ' °C'}
    />
  );
}
export function HumidityDisplay({ value }: { value: number | null }) {
  return (
    <MetricCard
      icon={<Droplets size={17} />}
      label="Humidity"
      value={value === null ? 'No reading' : value + '%'}
    />
  );
}
export function FanStatus({ on }: { on: boolean | null }) {
  return (
    <MetricCard
      icon={<Fan size={17} />}
      label="Ventilation fan"
      value={on === null ? 'Unknown' : on ? 'On' : 'Off'}
    />
  );
}
export function DeviceConnectivity({
  state,
}: {
  state: 'online' | 'offline' | 'unknown';
}) {
  const Icon =
    state === 'online' ? Wifi : state === 'offline' ? WifiOff : HelpCircle;
  return (
    <StatusIndicator
      icon={<Icon />}
      label={
        state === 'online'
          ? 'Device online'
          : state === 'offline'
            ? 'Device offline'
            : 'Connectivity unknown'
      }
      tone={state === 'online' ? 'success' : 'neutral'}
    />
  );
}
const statuses = {
  NORMAL: [CheckCircle2, 'success'],
  INSPECT: [Eye, 'warning'],
  STALE: [Clock, 'info'],
  NO_DATA: [MinusCircle, 'neutral'],
} as const;
export function WarehouseStatus({ status }: { status: Status }) {
  const [Icon, tone] = statuses[status];
  return (
    <span className={'sensor-' + status.toLowerCase()}>
      <StatusIndicator icon={<Icon />} label={status} tone={tone} />
    </span>
  );
}
export function LastUpdated({ timestamp }: { timestamp: string | null }) {
  return timestamp ? (
    <time className="technical" dateTime={timestamp}>
      {new Intl.DateTimeFormat('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'UTC',
      }).format(new Date(timestamp))}{' '}
      UTC
    </time>
  ) : (
    <span>No capture time</span>
  );
}
export function SimulatedDataIndicator({
  source,
}: {
  source: Reading['source'];
}) {
  return (
    <Badge tone={source === 'simulated' ? 'info' : 'neutral'}>
      {source === 'simulated' ? <FlaskConical /> : <Radio />}
      {source === 'simulated' ? 'Simulated data' : 'Device data'}
    </Badge>
  );
}
export function RecommendationBadge({
  decision,
}: {
  decision: CompareResponse['decision'];
}) {
  const style = {
    SELL: [ArrowUpRight, 'success'],
    HOLD: [Pause, 'info'],
    TIE: [Equal, 'neutral'],
  } as const;
  const [Icon, tone] = style[decision];
  return (
    <Badge tone={tone satisfies Tone}>
      <Icon />
      {decision}
    </Badge>
  );
}
