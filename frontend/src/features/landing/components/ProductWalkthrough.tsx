import { useState } from 'react';
import {
  Thermometer,
  Droplets,
  Eye,
  ArrowDownRight,
  ArrowUpRight,
} from 'lucide-react';
import { Badge } from '@/components/ui/Data';
import { comparisonFixtures, latestFixture } from '@/mocks/fixtures';
import './walkthrough.css';

const scenarios = [980, 900].map((weight) => {
  const fixture = comparisonFixtures.find(
    ({ input }) => input.expected_kg === weight,
  );
  if (!fixture) throw new Error('Missing walkthrough comparison fixture.');
  return fixture;
});
const rupees = (value: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);

export function ProductWalkthrough() {
  const [selected, setSelected] = useState(980);
  const scenario = scenarios.find(
    ({ input }) => input.expected_kg === selected,
  )!;
  const { input, result } = scenario;
  const waitingWins = result.decision === 'HOLD';
  const DifferenceIcon = waitingWins ? ArrowUpRight : ArrowDownRight;
  return (
    <section
      id="walkthrough"
      className="walkthrough"
      aria-labelledby="walkthrough-title"
    >
      <header className="walkthrough-heading">
        <p className="landing-kicker">FROM STORAGE TO SALE</p>
        <h2 id="walkthrough-title">
          A reading. A check.
          <br />A clearer decision.
        </h2>
        <p>
          Follow one example batch from a storage alert to a selling decision.
        </p>
      </header>
      <div className="walkthrough-observations">
        <article className="walkthrough-step">
          <div className="step-heading">
            <span className="mono">01 /</span>
            <h3>Monitor storage</h3>
          </div>
          <div className="reading-example">
            <Badge tone="info">Simulated reading</Badge>
            <dl>
              <div>
                <dt>
                  <Thermometer size={16} />
                  Temperature
                </dt>
                <dd>{latestFixture.reading?.temperature_c} °C</dd>
              </div>
              <div>
                <dt>
                  <Droplets size={16} />
                  Humidity
                </dt>
                <dd>{latestFixture.reading?.humidity_pct}%</dd>
              </div>
            </dl>
            <span className="inspection-prompt">
              <Eye size={16} />
              Check storage
            </span>
          </div>
          <p>
            The alert asks the farmer to inspect the crop batch and check its
            condition.
          </p>
        </article>
        <article className="walkthrough-step">
          <div className="step-heading">
            <span className="mono">02 /</span>
            <h3>Inspect the batch</h3>
          </div>
          <div className="inspection-example">
            <span className="mono">ILLUSTRATIVE WEIGHTS</span>
            <p className="batch-weight">
              1,000 <span>kg initial batch</span>
            </p>
            <p>
              After checking the produce, the farmer estimates how much will
              still be good enough to sell next week.
            </p>
          </div>
          <p>
            Humidity alone cannot estimate crop losses. The saleable weight
            comes from the farmer’s inspection.
          </p>
        </article>
      </div>
      <article className="walkthrough-decision">
        <div className="step-heading">
          <span className="mono">03 /</span>
          <h3>Sell today or wait</h3>
          <Badge>Example scenario</Badge>
        </div>
        <p>
          Choose an illustrative estimate for the same batch. See how it changes
          the comparison.
        </p>
        <dl className="comparison-assumptions">
          <div>
            <dt>Initial batch · illustrative</dt>
            <dd>{input.current_kg.toLocaleString('en-IN')} kg</dd>
          </div>
          <div>
            <dt>Today’s offer</dt>
            <dd>{rupees(input.today_inr_per_kg)}/kg</dd>
          </div>
          <div>
            <dt>Next week’s example price</dt>
            <dd>{rupees(input.future_inr_per_kg)}/kg</dd>
          </div>
          <div>
            <dt>Extra holding cost</dt>
            <dd>{rupees(input.extra_cost_inr)}</dd>
          </div>
        </dl>
        <fieldset className="weight-scenarios">
          <legend>Still saleable next week · illustrative weights</legend>
          {scenarios.map(({ input: example }) => (
            <label key={example.expected_kg}>
              <input
                type="radio"
                name="saleable-weight"
                value={example.expected_kg}
                checked={selected === example.expected_kg}
                onChange={() => setSelected(example.expected_kg)}
              />
              <span>
                <strong>{example.expected_kg} kg</strong> still saleable
              </span>
            </label>
          ))}
        </fieldset>
        <div
          className="comparison-results"
          aria-live="polite"
          aria-atomic="true"
        >
          <dl>
            <div>
              <dt>Sell today</dt>
              <dd>{rupees(result.sell_now_inr)}</dd>
              <span>For the initial batch</span>
            </div>
            <div>
              <dt>Wait until next week</dt>
              <dd>{rupees(result.hold_net_inr)}</dd>
              <span>After the extra holding cost</span>
            </div>
          </dl>
          <p className="comparison-difference">
            <DifferenceIcon size={22} />
            <span>
              Waiting brings{' '}
              <strong>
                {rupees(Math.abs(result.difference_inr))}{' '}
                {waitingWins ? 'more' : 'less'}
              </strong>{' '}
              than selling today.
            </span>
          </p>
        </div>
        <p className="comparison-disclaimer">
          Illustrative comparison using fixed demo results. Next week’s price
          and saleable weight are example assumptions.
        </p>
      </article>
    </section>
  );
}
