/**
 * EmiPage — full EMI calculator per spec 11.4.
 * Vehicle dropdown (searchable select) from GET /api/v1/public/vehicles.
 * Selecting a car fills the price. "Enter a custom price" keeps manual input.
 * ?vehicle=ID preselects that car. Sliders and breakdown kept.
 */
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getVehicles } from '../../api/publicApi';
import { calculateEmi, EMI_DEFAULTS, TERM_OPTIONS } from '../../utils/emi';
import { formatDisplayPrice, formatPrice } from '../../utils/formatters';
import useAuth from '../../hooks/useAuth';
import PageHeader from '../../components/layout/PageHeader';
import { Alert, Input, RadioGroup, Reveal, Select, SlantButton, Spinner } from '../../ui/kit';

export default function EmiPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { loggedIn } = useAuth();

  // Vehicle dropdown state
  const [vehicles, setVehicles] = useState([]);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [loadingVehicles, setLoadingVehicles] = useState(true);

  const defaultPrice = parseFloat(searchParams.get('price')) || 35000;
  const preselectedVehicleId = searchParams.get('vehicle') || '';

  const [inputs, setInputs] = useState({
    price: defaultPrice,
    downPaymentPct: EMI_DEFAULTS.downPaymentPct,
    annualRate: EMI_DEFAULTS.annualRate,
    termMonths: EMI_DEFAULTS.termMonths,
  });

  // Fetch vehicles on mount
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        setLoadingVehicles(true);
        const items = [];
        for (let page = 1; ; page++) {
          const { data } = await getVehicles({ page, page_size: 50 });
          items.push(...data.items);
          if (items.length >= data.total || data.items.length < 50) break;
        }
        setVehicles(items);

        // If ?vehicle=ID is in URL, preselect that car
        if (preselectedVehicleId) {
          const found = items.find((v) => String(v.vehicle_id) === String(preselectedVehicleId));
          if (found) {
            setSelectedVehicleId(String(found.vehicle_id));
            setInputs((prev) => ({ ...prev, price: parseFloat(found.price) }));
          }
        } else if (searchParams.get('price')) {
          // If ?price= is set, start in custom mode
          setCustomMode(true);
        }
      } catch {
        // If vehicle fetch fails, fallback to custom mode
        setCustomMode(true);
      } finally {
        setLoadingVehicles(false);
      }
    };
    fetchVehicles();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleVehicleSelect = (e) => {
    const val = e.target.value;
    if (val === '__custom__') {
      setCustomMode(true);
      setSelectedVehicleId('');
      return;
    }
    setCustomMode(false);
    setSelectedVehicleId(val);
    const found = vehicles.find((v) => String(v.vehicle_id) === val);
    if (found) {
      setInputs((prev) => ({ ...prev, price: parseFloat(found.price) }));
    }
  };

  const result = calculateEmi(inputs);

  const handleChange = (key, value) => {
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  // Filter vehicles by search text
  const filteredVehicles = vehicleSearch
    ? vehicles.filter((v) => {
        const label = `${v.year} ${v.make} ${v.model}`.toLowerCase();
        return label.includes(vehicleSearch.toLowerCase());
      })
    : vehicles;

  const priceInvalid = customMode && !(inputs.price > 0);
  const share = (part) => (inputs.price > 0 && result.totalPayable > 0 ? (part / result.totalPayable) * 100 : 0);

  return (
    <div className="bg-paper text-ink">
      <PageHeader crumbs={[{ label: 'EMI calculator' }]} eyebrow="Finance" title="EMI calculator"
        subtitle="Calculate your monthly car loan payments" />

      <div className="ae-container grid gap-8 pb-20 pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
        {/* Inputs */}
        <Reveal as="section" aria-labelledby="emi-inputs-title" className="space-y-6 rounded-ae border border-line p-6 sm:p-8">
          <h2 id="emi-inputs-title" className="ae-display text-2xl uppercase">Loan details</h2>

          {/* Vehicle picker */}
          {loadingVehicles ? (
            <p className="flex items-center gap-2 text-sm text-ink-muted" role="status"><Spinner /> Loading vehicles…</p>
          ) : (
            <div className="space-y-3">
              {/* Search input for filtering */}
              {vehicles.length > 5 && !customMode && (
                <Input id="emi-vehicle-search" type="search" label="Search vehicles" placeholder="Make or model"
                  value={vehicleSearch} onChange={(e) => setVehicleSearch(e.target.value)} />
              )}
              <Select id="emi-vehicle" label="Select vehicle" value={customMode ? '__custom__' : selectedVehicleId} onChange={handleVehicleSelect}>
                <option value="" disabled>Choose a vehicle…</option>
                {filteredVehicles.map((v) => (
                  <option key={v.vehicle_id} value={String(v.vehicle_id)}>
                    {v.year} {v.make} {v.model} — {formatDisplayPrice(v.price)}
                  </option>
                ))}
                <option value="__custom__">Enter a custom price</option>
              </Select>
            </div>
          )}

          {/* Custom price input — only in custom mode */}
          {customMode && (
            <Input id="emi-price" type="number" min="1000" step="100" label="Vehicle price ($)" value={inputs.price}
              onChange={(e) => handleChange('price', parseFloat(e.target.value) || 0)}
              error={priceInvalid ? 'Enter a vehicle price above $0 to see the monthly payment.' : undefined} />
          )}

          {/* Selected vehicle price display — only in vehicle mode */}
          {!customMode && selectedVehicleId && (
            <div className="flex items-baseline justify-between gap-4 border-b border-line pb-3">
              <span className="text-sm text-ink-muted">Vehicle price</span>
              <span className="ae-tabular text-lg font-semibold">{formatPrice(inputs.price)}</span>
            </div>
          )}

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="emi-down-payment" className="ae-label text-ink-muted">Down payment</label>
              <span className="ae-tabular text-sm font-semibold">{inputs.downPaymentPct}% · {formatPrice(result.downPayment)}</span>
            </div>
            <input id="emi-down-payment" type="range" min="0" max="80" step="5" value={inputs.downPaymentPct}
              onChange={(e) => handleChange('downPaymentPct', parseFloat(e.target.value))}
              className="ae-range mt-2 w-full" aria-valuetext={`${inputs.downPaymentPct} percent`} />
            <div className="ae-tabular mt-1 flex justify-between text-xs text-ink-muted"><span>0%</span><span>80%</span></div>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <label htmlFor="emi-interest-rate" className="ae-label text-ink-muted">Annual interest rate</label>
              <span className="ae-tabular text-sm font-semibold">{inputs.annualRate}%</span>
            </div>
            <input id="emi-interest-rate" type="range" min="0" max="25" step="0.5" value={inputs.annualRate}
              onChange={(e) => handleChange('annualRate', parseFloat(e.target.value))}
              className="ae-range mt-2 w-full" aria-valuetext={`${inputs.annualRate} percent`} />
            <div className="ae-tabular mt-1 flex justify-between text-xs text-ink-muted"><span>0%</span><span>25%</span></div>
          </div>

          <RadioGroup label="Loan term" name="emi-term" value={inputs.termMonths} columns={3}
            onChange={(t) => handleChange('termMonths', Number(t))}
            options={TERM_OPTIONS.map((t) => ({ value: t, label: `${t} months` }))} />
        </Reveal>

        {/* Results */}
        <Reveal as="section" aria-labelledby="emi-result-title" className="space-y-6">
          <div className="rounded-ae bg-night p-8 text-white">
            <h2 id="emi-result-title" className="ae-label text-night-muted">Monthly EMI</h2>
            <p className="ae-tabular mt-2 text-5xl font-semibold" aria-live="polite">{formatPrice(result.emi)}</p>
            <p className="mt-2 text-sm text-night-muted">per month for {result.termMonths} months</p>
          </div>

          {/* Breakdown */}
          <dl className="divide-y divide-line rounded-ae border border-line">
            {[
              ['Vehicle price', formatPrice(inputs.price)],
              [`Down payment (${inputs.downPaymentPct}%)`, `−${formatPrice(result.downPayment)}`],
              ['Loan amount', formatPrice(result.principal)],
              ['Total interest', formatPrice(result.totalInterest)],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
                <dt className="text-ink-muted">{label}</dt><dd className="ae-tabular font-medium">{value}</dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-4 bg-ink/[0.03] px-5 py-3 text-sm">
              <dt className="font-semibold">Total payable</dt><dd className="ae-tabular font-semibold">{formatPrice(result.totalPayable)}</dd>
            </div>
          </dl>

          {/* Visual breakdown bar */}
          <div className="rounded-ae border border-line p-5">
            <h3 className="ae-label text-ink-muted">Payment composition</h3>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-line" aria-hidden="true">
              <div className="h-full bg-accent transition-all" style={{ width: `${share(result.principal)}%` }} title={`Principal: ${formatPrice(result.principal)}`} />
              <div className="h-full bg-warning transition-all" style={{ width: `${share(result.totalInterest)}%` }} title={`Interest: ${formatPrice(result.totalInterest)}`} />
              <div className="h-full bg-success transition-all" style={{ width: `${share(result.downPayment)}%` }} title={`Down Payment: ${formatPrice(result.downPayment)}`} />
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink">
              <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-accent" />Loan {formatPrice(result.principal)}</li>
              <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-warning" />Interest {formatPrice(result.totalInterest)}</li>
              <li className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-success" />Down payment {formatPrice(result.downPayment)}</li>
            </ul>
          </div>

          {/* Ask about finance */}
          <SlantButton onClick={() => {
            if (!loggedIn) {
              navigate('/login?next=' + encodeURIComponent('/emi-calculator'));
            }
            // TODO: prefilled enquiry in P40
          }}>
            Ask about finance
          </SlantButton>
        </Reveal>
      </div>

      {/* Disclaimer */}
      <div className="ae-container pb-20">
        <Alert tone="warning" title="Note">
          This calculator provides estimates for illustration purposes only. Actual loan terms, interest rates, and
          eligibility may vary. This is a demo project — no real financing is available.
        </Alert>
      </div>
    </div>
  );
}
