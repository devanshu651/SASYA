import { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  Plus,
  Bookmark,
  MoreHorizontal,
  Info,
  Layers3,
  Warehouse,
  Boxes,
  Check,
  RotateCcw,
} from 'lucide-react';
import { Button, IconButton } from '@/components/ui/Buttons';
import {
  Card,
  Badge,
  MetricCard,
  ProgressBar,
  Table,
  Avatar,
  Tooltip,
  EmptyState,
  Skeleton,
  StatusIndicator,
} from '@/components/ui/Data';
import {
  FormField,
  Input,
  Select,
  Textarea,
  PasswordInput,
  Checkbox,
  RadioGroup,
  Switch,
  SearchInput,
} from '@/components/ui/Forms';
import {
  Alert,
  ErrorState,
  ModalDialog,
  ConfirmationDialog,
} from '@/components/ui/Feedback';
import { Tabs, DropdownMenu, ThemeToggle } from '@/components/ui/Navigation';
import {
  WarehouseStatus,
  RecommendationBadge,
} from '@/features/warehouse/WarehouseParts';
import { useTheme } from '@/app/theme';
type Notify = { notify: (message: string) => void };
export function ButtonsDemo({ notify }: Notify) {
  const [count, setCount] = useState(0),
    [bookmark, setBookmark] = useState(false),
    [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Card className="stack">
      <div className="row">
        <Button
          leftIcon={<Plus size={16} />}
          onClick={() => setCount(count + 1)}
        >
          Add sample
        </Button>
        <Button
          variant="secondary"
          rightIcon={<ArrowRight size={15} />}
          onClick={() => document.getElementById('forms')?.scrollIntoView()}
        >
          View forms
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setLoading(true);
            timer.current = window.setTimeout(() => {
              setLoading(false);
              notify('Sample refreshed');
            }, 900);
          }}
          loading={loading}
        >
          Refresh
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            setCount(0);
            notify('Sample count reset');
          }}
        >
          Reset
        </Button>
        <Button
          variant="destructive"
          disabled={!count}
          onClick={() => setCount(count - 1)}
        >
          Remove one
        </Button>
        <Tooltip label="Bookmark this example">
          <IconButton
            label="Bookmark example"
            variant="outline"
            aria-pressed={bookmark}
            onClick={() => setBookmark(!bookmark)}
          >
            <Bookmark size={17} fill={bookmark ? 'currentColor' : 'none'} />
          </IconButton>
        </Tooltip>
      </div>
      <p aria-live="polite" className="small muted">
        Sample count: {count}
        {bookmark ? ' · Bookmarked' : ''}
      </p>
      <div className="row">
        {(['sm', 'md', 'lg'] as const).map((s, i) => (
          <Button
            key={s}
            size={s}
            variant="outline"
            onClick={() =>
              notify(['Small', 'Medium', 'Large'][i] + ' button selected')
            }
          >
            {['Small', 'Medium', 'Large'][i]}
          </Button>
        ))}
        <Button disabled>Disabled</Button>
      </div>
    </Card>
  );
}
export function FormsDemo({ notify }: Notify) {
  const [name, setName] = useState(''),
    [error, setError] = useState(''),
    [unit, setUnit] = useState('Kilograms');
  const input = useRef<HTMLInputElement>(null);
  return (
    <form
      noValidate
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setError('Enter a batch name.');
          input.current?.focus();
          return;
        }
        setError('');
        notify('Preview form validated');
      }}
    >
      <div className="ui-grid">
        <FormField
          label="Batch name"
          error={error}
          hint="Give this sample an identifiable name."
        >
          {(a) => (
            <Input
              {...a}
              ref={input}
              required
              value={name}
              placeholder="e.g. Soybean · West shed"
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
            />
          )}
        </FormField>
        <FormField label="Crop">
          {(a) => (
            <Select {...a}>
              {crops.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
          )}
        </FormField>
      </div>
      <div className="ui-grid">
        <FormField
          label="Sample password"
          hint="Use a made-up value for this control."
        >
          {(a) => (
            <PasswordInput
              {...a}
              autoComplete="off"
              placeholder="Enter a sample value"
            />
          )}
        </FormField>
        <FormField label="Assigned warehouse">
          {(a) => <Input {...a} disabled value="West shed" readOnly />}
        </FormField>
      </div>
      <FormField label="Inspection notes">
        {(a) => <Textarea {...a} placeholder="Record a sample observation" />}
      </FormField>
      <RadioGroup
        label="Quantity unit"
        options={['Kilograms', 'Tonnes']}
        value={unit}
        onChange={setUnit}
      />
      <div className="row">
        <Checkbox label="Include notes" defaultChecked />
        <Switch label="Enable reminders" />
      </div>
      <div>
        <Button type="submit" leftIcon={<Check size={16} />}>
          Validate form
        </Button>
      </div>
    </form>
  );
}
export function MetricsDemo() {
  return (
    <div className="stack">
      <div className="ui-grid">
        <MetricCard
          label="Sample lots"
          value="06"
          icon={<Layers3 size={16} />}
          detail="Six crop varieties"
        />
        <MetricCard
          label="Warehouse locations"
          value="03"
          icon={<Warehouse size={16} />}
          detail="North, east and west sheds"
        />
        <MetricCard
          label="Recorded inventory"
          value="8.4 t"
          icon={<Boxes size={16} />}
          detail="Illustrative batch weights"
        />
      </div>
      <Card>
        <ProgressBar value={70} label="Sample storage occupancy" />
      </Card>
    </div>
  );
}
export function StatusDemo() {
  return (
    <Card>
      <Tabs
        label="Status examples"
        items={[
          {
            id: 'warehouse',
            label: 'Warehouse',
            content: (
              <div className="row">
                {(['NORMAL', 'INSPECT', 'STALE', 'NO_DATA'] as const).map(
                  (s) => (
                    <WarehouseStatus key={s} status={s} />
                  ),
                )}
              </div>
            ),
          },
          {
            id: 'comparison',
            label: 'Comparison',
            content: (
              <div className="row">
                {(['SELL', 'HOLD', 'TIE'] as const).map((d) => (
                  <RecommendationBadge key={d} decision={d} />
                ))}
              </div>
            ),
          },
          {
            id: 'general',
            label: 'General',
            content: (
              <div className="row">
                <Badge>Draft</Badge>
                <StatusIndicator label="Ready" tone="success" />
                <StatusIndicator label="Failed" tone="error" />
              </div>
            ),
          },
        ]}
      />
    </Card>
  );
}
const crops = ['Soybean', 'Orange', 'Wheat', 'Chickpea', 'Rice', 'Onion'];
const inventory = crops.map((crop, i) => ({
  crop,
  lot: 'S-' + String(101 + i),
  warehouse: ['West shed', 'East shed', 'North shed'][i % 3],
  kg: [1200, 800, 2400, 900, 2000, 1100][i],
}));
export function TableDemo() {
  const [filter, setFilter] = useState(''),
    [sort, setSort] = useState<'lot' | 'crop'>('lot');
  const rows = inventory
    .filter((r) => r.crop.toLowerCase().includes(filter.toLowerCase()))
    .sort((a, b) => a[sort].localeCompare(b[sort]));
  return (
    <div className="stack">
      <div className="table-tools">
        <SearchInput
          aria-label="Filter sample crops"
          placeholder="Filter crops…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <DropdownMenu
          trigger={
            <Button
              variant="outline"
              size="sm"
              rightIcon={<MoreHorizontal size={16} />}
            >
              Sort
            </Button>
          }
          items={[
            { label: 'By lot', onSelect: () => setSort('lot') },
            { label: 'By crop', onSelect: () => setSort('crop') },
          ]}
        />
      </div>
      {rows.length ? (
        <Table
          caption="Illustrative crop inventory"
          headings={['Lot', 'Crop', 'Warehouse', 'Weight']}
        >
          {rows.map((r) => (
            <tr key={r.lot}>
              <td className="technical">{r.lot}</td>
              <td>
                <strong>{r.crop}</strong>
              </td>
              <td>{r.warehouse}</td>
              <td className="technical">{r.kg?.toLocaleString('en-IN')} kg</td>
            </tr>
          ))}
        </Table>
      ) : (
        <EmptyState
          title="No matching crops"
          description="Try another crop name."
          action={
            <Button size="sm" onClick={() => setFilter('')}>
              Clear filter
            </Button>
          }
        />
      )}
    </div>
  );
}
export function FeedbackDemo({ notify }: Notify) {
  const [selected, setSelected] = useState(true);
  return (
    <div className="stack">
      <Alert title="Illustrative inventory" tone="info">
        Changes in this guide apply only to the current preview.
      </Alert>
      <div className="row">
        <ModalDialog
          title="Sample batch details"
          description="Soybean · S-101 · West shed"
          trigger={<Button variant="outline">Open dialog</Button>}
        >
          <div className="row">
            <Avatar name="Field Operator" />
            <span className="small">Assigned to Field Operator</span>
          </div>
        </ModalDialog>
        <Checkbox
          label="Select sample lot S-101"
          checked={selected}
          onChange={(e) => setSelected(e.target.checked)}
        />
        <ConfirmationDialog
          title="Clear preview selection?"
          description="Clear the selection for this demonstration."
          action="Clear selection"
          trigger={
            <Button variant="outline" disabled={!selected}>
              Test confirmation
            </Button>
          }
          onConfirm={() => {
            setSelected(false);
            notify('Preview selection cleared');
          }}
        />
        <Button
          variant="secondary"
          onClick={() => notify('Sample notification received')}
        >
          Show notification
        </Button>
      </div>
    </div>
  );
}
export function StatesDemo() {
  const [state, setState] = useState('Empty');
  return (
    <div className="stack">
      <RadioGroup
        label="Preview state"
        options={['Empty', 'Loading', 'Error']}
        value={state}
        onChange={setState}
      />
      {state === 'Loading' ? (
        <Skeleton label="Loading sample lots" />
      ) : state === 'Error' ? (
        <ErrorState
          message="The sample inventory is unavailable."
          onRetry={() => setState('Empty')}
        />
      ) : (
        <EmptyState
          title="No batches selected"
          description="Choose a state above to inspect its presentation."
        />
      )}
    </div>
  );
}
export function ThemeDemo() {
  const { preference } = useTheme();
  return (
    <Card className="row">
      <ThemeToggle />
      <span className="small">
        Current preference: <strong>{preference}</strong>
      </span>
    </Card>
  );
}
export function ResponsiveDemo() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const update = () => setWidth(window.innerWidth);
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  return (
    <Card className="stack">
      <div className="row">
        <Info size={16} />
        <span className="small">
          Current viewport <strong className="technical">{width} px</strong>
        </span>
      </div>
      <div
        className="grid-ruler"
        role="img"
        aria-label="Responsive column example"
      >
        {[1, 2, 3, 4, 5, 6].map((x) => (
          <i key={x} />
        ))}
      </div>
    </Card>
  );
}
export function OverviewAction() {
  return (
    <a className="text-action row" href="#overview">
      <RotateCcw size={14} />
      Back to overview
    </a>
  );
}
