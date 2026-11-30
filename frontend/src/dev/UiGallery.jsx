// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Dev-only component gallery at /__ui. Loaded only when import.meta.env.DEV is true, so production builds
 * contain no trace of it (verified by searching the build output for AE_UI_GALLERY_MARKER).
 * Images are generated SVG placeholders, not photos.
 */
import { useState } from 'react';
import {
  Alert, PasswordInput, RadioGroup, StarRatingInput, Toast,
  Badge, Button, Card, Carousel, Checkbox, Drawer, IconButton, Icons, Input, Lightbox, MenuSquare, Modal,
  Pagination, Reveal, SectionTitle, Select, ShowMore, Skeleton, SkeletonCard, SlantButton, Spinner, StageTracker,
  Tag, TextLink, Textarea, Logo, LogoLoader, CarCard, DataTable, StatCard, EmptyState,
} from '../ui/kit';
import { formatApiDateTime } from '../utils/apiDate';
import { formatDisplayDateTime, formatDisplayTime } from '../utils/displayDates';

const AE_UI_GALLERY_MARKER = 'AE_UI_GALLERY_MARKER';

const COLORS = ['paper', 'surface', 'ink', 'ink-muted', 'line', 'night', 'night-2', 'night-muted', 'accent',
  'accent-hover', 'accent-on-dark', 'stripe', 'focus', 'success', 'warning', 'danger', 'info'];
const STATES = [undefined, 'hover', 'focus'];
// Measured WCAG contrast for the main pairings (docs/DECISIONS.md, theme G).
const CONTRAST = [
  ['ink on paper', 'var(--ae-ink)', 'var(--ae-paper)', '17.4'],
  ['ink-muted on paper', 'var(--ae-ink-muted)', 'var(--ae-paper)', '6.0'],
  ['accent text on paper', 'var(--ae-accent)', 'var(--ae-paper)', '7.2'],
  ['white on accent', '#fff', 'var(--ae-accent)', '7.2'],
  ['white on accent-hover', '#fff', 'var(--ae-accent-hover)', '9.8'],
  ['white on night', '#fff', 'var(--ae-night)', '19.7'],
  ['night-muted on night', 'var(--ae-night-muted)', 'var(--ae-night)', '9.0'],
  ['accent-on-dark on night', 'var(--ae-accent-on-dark)', 'var(--ae-night)', '6.2'],
  ['accent-on-dark on night-2', 'var(--ae-accent-on-dark)', 'var(--ae-night-2)', '5.6'],
  ['danger on paper', 'var(--ae-danger)', 'var(--ae-paper)', '5.6'],
  ['success on paper', 'var(--ae-success)', 'var(--ae-paper)', '5.3'],
];
const VARIANTS = [
  ['primary', 'Primary (split, default)'], ['tricolour', 'Tricolour (optional)'], ['outline', 'Outline'], ['ghost', 'Ghost'],
];
const NOW = 'Book test drive';
const sampleCar = { make: 'Toyota', model: 'Camry', year: 2023, priceLabel: '$28,500', specs: ['2023', '12,400 km', 'Petrol'] };

function placeholder(n, tone = '#161D25') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">`
    + `<stop offset="0" stop-color="#2a3440"/><stop offset="1" stop-color="${tone}"/></linearGradient></defs>`
    + `<rect width="800" height="600" fill="url(#g)"/><path d="M140 400h520l-60-90H260z" fill="#0F1419" opacity=".55"/>`
    + `<text x="400" y="300" fill="#A7B0BA" font-family="Inter, sans-serif" font-size="48" text-anchor="middle">Placeholder ${n}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
const IMAGES = [1, 2, 3, 4, 5].map((n) => ({ src: placeholder(n), alt: `Placeholder image ${n}` }));

function Block({ title, children, dark = false }) {
  return (
    <section className={dark ? 'bg-night py-12 text-white' : 'border-t border-line py-12'}>
      <div className="ae-container">
        <h2 className={`ae-label mb-6 ${dark ? 'text-night-muted' : 'text-ink-muted'}`}>{title}</h2>
        {children}
      </div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-4">
      {label && <span className="w-24 shrink-0 text-xs text-ink-muted">{label}</span>}
      {children}
    </div>
  );
}

function GalleryTable() {
  const [sort, setSort] = useState({ key: 'make', direction: 'asc' });
  const rows = [
    { id: 1, make: 'Toyota', model: 'Camry', year: 2023, price: '$28,500', status: 'Available' },
    { id: 2, make: 'BMW', model: 'M4 Competition', year: 2021, price: '$82,000', status: 'Reserved' },
  ];
  return (
    <DataTable caption="Example vehicles" sort={sort} onSort={setSort} rows={rows} onRowClick={() => {}} rowLabel={(r) => `Open ${r.make} ${r.model}`}
      columns={[
        { key: 'make', label: 'Make', sortable: true, primary: true },
        { key: 'model', label: 'Model', sortable: true },
        { key: 'year', label: 'Year', sortable: true },
        { key: 'price', label: 'Price', align: 'right', sortable: true },
        { key: 'status', label: 'Status', render: (r) => <Badge tone={r.status === 'Available' ? 'success' : 'warning'}>{r.status}</Badge> },
      ]}
      footer={<Pagination page={1} pages={3} onChange={() => {}} />} />
  );
}

export default function UiGallery() {
  const [modal, setModal] = useState(false);
  const [toast, setToast] = useState(false);
  const [hold, setHold] = useState(14);
  const [stars, setStars] = useState(4);
  const [note, setNote] = useState('Great car, smooth test drive.');
  const [formError, setFormError] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [light, setLight] = useState(null);
  const [menu, setMenu] = useState(false);
  const [shown, setShown] = useState(12);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(2);

  const more = () => {
    setLoadingMore(true);
    setTimeout(() => { setShown((s) => Math.min(s + 12, 40)); setLoadingMore(false); }, 700);
  };

  return (
    <div className="min-h-screen bg-paper font-sans text-ink" data-gallery={AE_UI_GALLERY_MARKER}>
      <header className="flex items-center justify-between border-b border-line bg-surface pl-4 sm:pl-8">
        <Logo variant="lockup" size="md" />
        <div className="flex items-center gap-3">
          <span className="hidden sm:block"><Button variant="line" size="sm">Book test drive</Button></span>
          <MenuSquare open={menu} onClick={() => setMenu((o) => !o)} />
        </div>
      </header>

      <div className="ae-container py-12">
        <SectionTitle level={1} size="hero" eyebrow="Dev only · /__ui">Component gallery</SectionTitle>
        <p className="mt-4 max-w-2xl text-ink-muted">
          Every AutoEdge primitive in its default, hover, focus, disabled and loading states. This page exists only in
          development builds.
        </p>
      </div>

      <Block title="Logo (supplied shield, inlined; wordmark in Cinzel)">
        <Row label="mark">
          {['xs', 'sm', 'md', 'lg', 'xl'].map((s) => <Logo key={s} size={s} label={`AutoEdge ${s}`} />)}
        </Row>
        <Row label="lockup">
          <Logo variant="lockup" size="sm" /><Logo variant="lockup" size="md" /><Logo variant="lockup" size="lg" />
        </Row>
        <Row label="loader"><LogoLoader compact /></Row>
        <Row label="favicons">
          {[16, 32, 64, 160].map((px) => (
            <span key={px} className="inline-flex items-end gap-2">
              <span className="inline-flex items-center justify-center bg-surface p-2 ring-1 ring-line"><img src={px >= 64 ? '/favicon-large.svg' : '/favicon.svg'} width={px} height={px} alt={`Favicon ${px}px on white`} /></span>
              <span className="inline-flex items-center justify-center bg-night p-2"><img src={px >= 64 ? '/favicon-large.svg' : '/favicon.svg'} width={px} height={px} alt={`Favicon ${px}px on dark`} /></span>
            </span>
          ))}
        </Row>
      </Block>

      <Block title="Colour tokens">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {COLORS.map((name) => (
            <div key={name} className="overflow-hidden rounded-ae border border-line bg-surface">
              <div className="h-14" style={{ background: `var(--ae-${name})` }} />
              <p className="px-2 py-1.5 text-xs">{name}</p>
            </div>
          ))}
        </div>
        <h3 className="ae-label mb-3 mt-8 text-ink-muted">Measured contrast</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {CONTRAST.map(([name, fg, bg, ratio]) => (
            <div key={name} className="flex items-center justify-between gap-3 rounded-ae border border-line px-3 py-2" style={{ background: bg }}>
              <span className="text-sm font-medium" style={{ color: fg }}>{name}</span>
              <span className="ae-tabular rounded-ae-sm bg-surface px-2 py-0.5 text-xs font-semibold text-ink">{ratio}:1</span>
            </div>
          ))}
        </div>
      </Block>

      <Block title="Typography">
        <SectionTitle size="hero" eyebrow="Hero · Playfair Display">Drive the edge</SectionTitle>
        <SectionTitle size="section" eyebrow="Section" number="01" className="mt-10">Newest cars</SectionTitle>
        <SectionTitle size="page" eyebrow="Page title" className="mt-8">My deals</SectionTitle>
        <p className="mt-6 max-w-2xl text-base">Body text in Inter. Money and dates use tabular figures:
          <span className="ae-tabular font-semibold"> $28,500.00 · $1,234.50</span>.</p>
        <p className="mt-2 text-sm text-ink-muted">Secondary text uses ink-muted (6.0:1 on white).</p>
        <div className="mt-4 flex flex-wrap gap-6"><Tag>Small label</Tag><Tag tone="accent">Accent label</Tag></div>
      </Block>

      <Block title="Slanted buttons on white (default primary is split: green bar rises on hover)">
        {VARIANTS.map(([variant, name]) => (
          <Row key={variant} label={name}>
            {STATES.map((st) => <SlantButton key={st || 'd'} variant={variant} state={st}>{st || NOW}</SlantButton>)}
            <SlantButton variant={variant} disabled>Disabled</SlantButton>
            <SlantButton variant={variant} loading>Show more</SlantButton>
          </Row>
        ))}
        <Row label="Icon">
          {STATES.map((st) => <SlantButton key={st || 'd'} state={st} icon={<Icons.ChevronRight className="h-5 w-5" />} label={`Next (${st || 'default'})`} />)}
          <SlantButton variant="tricolour" icon={<Icons.ChevronRight className="h-5 w-5" />} label="Next (tricolour)" />
          <SlantButton variant="outline" icon={<Icons.ArrowUp className="h-5 w-5" />} label="Scroll to the top" />
          <SlantButton icon={<Icons.Pause className="h-4 w-4" />} label="Pause" disabled />
        </Row>
        <Row label="Link"><SlantButton as="a" href="#top">Go to cars</SlantButton><SlantButton as="a" href="#top" arrow>With arrow</SlantButton><SlantButton as="a" href="#top" variant="outline" arrow={false}>Browse cars</SlantButton></Row>
      </Block>

      <Block title="Slanted buttons on night" dark>
        {[['primary', 'Primary (split)'], ['tricolour', 'Tricolour'], ['onDark', 'On dark']].map(([variant, name]) => (
          <Row key={variant} label={name}>
            {STATES.map((st) => <SlantButton key={st || 'd'} variant={variant} state={st}>{st || NOW}</SlantButton>)}
            <SlantButton variant={variant} disabled>Disabled</SlantButton>
            <SlantButton variant={variant} loading>Show more</SlantButton>
          </Row>
        ))}
        <Row label="Icon">
          <SlantButton variant="onDark" icon={<Icons.ChevronLeft className="h-5 w-5" />} label="Previous" />
          <SlantButton variant="onDark" icon={<Icons.ChevronRight className="h-5 w-5" />} label="Next" state="hover" />
        </Row>
      </Block>

      <section className="bg-accent py-12 text-white">
        <div className="ae-container">
          <h2 className="ae-label mb-6 text-white">Slanted buttons on the red band</h2>
          <Row>
            {STATES.map((st) => <SlantButton key={st || 'd'} variant="white" state={st}>{st || 'Browse cars'}</SlantButton>)}
            <SlantButton variant="onDark" arrow={false}>Create account</SlantButton>
            <SlantButton variant="onDark" arrow={false} state="hover">Hover</SlantButton>
          </Row>
        </div>
      </section>

      <Block title="Car card (shared: Home now, Cars list in Phase 4)">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <CarCard {...sampleCar} href="#top" imageUrl={IMAGES[0].src} status={{ label: 'In stock', tone: 'success' }} onCompare={() => {}}
            onWishlist={() => {}} wishlisted meta={<p className="flex items-center gap-1.5 text-xs text-ink-muted"><Icons.Star className="h-4 w-4 fill-current text-warning" /><span className="font-semibold text-ink">4.5</span>(12 reviews)</p>}
            actions={<a href="#top" className="ae-label ae-link inline-flex min-h-[44px] items-center">Buy now</a>} />
          <CarCard {...sampleCar} href="#top" imageUrl={IMAGES[1].src} status={{ label: 'Only 2 left', tone: 'warning' }} state="hover" onCompare={() => {}} compareSelected />
          <CarCard {...sampleCar} href="#top" status={{ label: 'In stock', tone: 'success' }} />
          <CarCard {...sampleCar} href="#top" imageUrl={IMAGES[2].src} outOfStock status={{ label: 'Out of stock', tone: 'neutral' }}
            footer={<SlantButton variant="outline" arrow={false}>Request this car</SlantButton>} />
        </div>
        <p className="mt-3 text-xs text-ink-muted">Cards: in stock with wishlist saved, rating and Buy now (Cars list) · hover with compare selected · no photo (shield) · out of stock with request.</p>
      </Block>

      <Block title="Buttons">
        {['solid', 'outline', 'ghost', 'line', 'dark'].map((variant) => (
          <Row key={variant} label={variant}>
            {STATES.map((s) => <Button key={s || 'd'} variant={variant} state={s}>{s || 'Default'}</Button>)}
            <Button variant={variant} disabled>Disabled</Button>
            <Button variant={variant} loading>Save</Button>
          </Row>
        ))}
        <Row label="sizes"><Button size="sm">Small</Button><Button>Medium</Button><Button size="lg">Large</Button></Row>
      </Block>

      <Block title="Icon buttons, links, spinner">
        <Row label="tones">
          <IconButton label="Zoom image"><Icons.Zoom /></IconButton>
          <IconButton label="Add to wishlist" pressed={false}><Icons.Heart /></IconButton>
          <IconButton label="Compare"><Icons.Compare /></IconButton>
          <IconButton label="Next" tone="accent"><Icons.ChevronRight /></IconButton>
          <IconButton label="Previous" tone="accent" disabled><Icons.ChevronLeft /></IconButton>
          <IconButton label="Close" tone="dark"><Icons.Close /></IconButton>
        </Row>
        <Row label="text link"><p>Read the <TextLink href="#top">cancellation terms</TextLink> before paying.</p></Row>
        <Row label="spinner"><Spinner label="Loading cars…" /></Row>
      </Block>

      <Block title="Form fields (underline: storefront)">
        <div className="grid gap-8 md:grid-cols-2">
          <Input label="Full name" placeholder="Your name" />
          <Input label="Email" state="focus" defaultValue="buyer@example.com" hint="Forced focus look" />
          <Input label="Phone" error="Enter a phone number with country code" defaultValue="0300" required />
          <Input label="Disabled" disabled defaultValue="Read only" />
          <Select label="Body type" defaultValue=""><option value="" disabled>Choose…</option><option>SUV</option><option>Sedan</option></Select>
          <Textarea label="Message" placeholder="How can we help?" />
          <Checkbox label="I accept the privacy policy" />
          <Checkbox label="Required checkbox" error="Please accept to continue" />
        </div>
      </Block>

      <Block title="Phase 6 fields: password, counter, radio group, star rating">
        <div className="grid gap-8 md:grid-cols-2">
          <PasswordInput label="Password" defaultValue="Demo@1234" hint="The eye button shows or hides it (44px, keyboard reachable)." />
          <PasswordInput label="Confirm password" error="Passwords do not match" defaultValue="Demo" />
          <Textarea label="Review" showCount maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} hint="Counter on the right." />
          <Textarea label="Review (error)" error="Review must be at least 10 characters." defaultValue="Too short" />
          <RadioGroup label="Hold period" value={hold} onChange={(v) => setHold(Number(v))}
            options={[7, 14, 21, 30].map((d) => ({ value: d, label: `${d} days` }))} />
          <RadioGroup label="Hold period (error)" value="" error="Choose a hold period." options={[{ value: 7, label: '7 days' }, { value: 14, label: '14 days' }]} columns={2} />
          <StarRatingInput label="Rating" required value={stars} onChange={setStars} />
          <StarRatingInput label="Rating (error)" value={0} error="Please select a rating (1-5 stars)." />
        </div>
      </Block>

      <Block title="Alerts and toast">
        <div className="grid gap-4 md:grid-cols-2">
          <Alert tone="info">Demo project — no real money is being charged. This is a simulated bank transaction.</Alert>
          <Alert tone="success" title="Review submitted">Thanks, your review is now visible.</Alert>
          <Alert tone="warning">Your hold expires in 2 days.</Alert>
          <Alert tone="error" actions={<a href="#top" className="ae-link font-semibold">Top up demo balance</a>}>
            Insufficient funds — you need $2,650.00 but have $500.00
          </Alert>
        </div>
        <Row label="toast"><SlantButton variant="outline" arrow={false} onClick={() => setToast(true)}>Show toast</SlantButton></Row>
      </Block>

      <Block title="Form fields (boxed: staff portal)">
        <div className="grid gap-6 md:grid-cols-3">
          <Input variant="boxed" label="VIN" placeholder="17 characters" />
          <Input variant="boxed" label="Focused" state="focus" defaultValue="JTDKN3DU0A0100001" />
          <Select variant="boxed" label="Status" defaultValue="Open"><option>Open</option><option>Closed</option></Select>
        </div>
      </Block>

      <Block title="Cards, badges, skeletons">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {['default', 'hover'].map((s) => (
            <Card key={s} interactive state={s === 'hover' ? 'hover' : undefined} className="overflow-hidden">
              <div className="overflow-hidden"><img className="ae-zoom block aspect-[4/3] w-full object-cover" src={IMAGES[0].src} alt="" /></div>
              <div className="space-y-2 p-5">
                <Tag>Toyota</Tag>
                <p className="ae-display text-xl">Camry 2023</p>
                <p className="ae-tabular font-semibold">$28,500</p>
                <p className="text-xs text-ink-muted">Card {s}</p>
              </div>
            </Card>
          ))}
          <SkeletonCard />
          <Card className="space-y-3 p-5"><Skeleton className="h-5 w-1/2" /><Skeleton lines={4} /></Card>
        </div>
        <Row label="status">
          <p className="flex items-center gap-1.5 text-sm font-medium text-danger"><Icons.Alert className="h-4 w-4" />Payment failed: insufficient funds</p>
          <p className="flex items-center gap-1.5 text-sm font-medium text-success"><Icons.Check className="h-4 w-4" />Payment received</p>
          <span className="text-sm text-ink-muted">Accent (brand) vs danger (errors):</span>
          <span className="rounded-ae-sm bg-accent px-3 py-1 text-xs text-white">accent</span>
          <span className="rounded-ae-sm bg-danger px-3 py-1 text-xs text-white">danger</span>
        </Row>
        <Row label="badges">
          {['neutral', 'accent', 'success', 'warning', 'danger', 'info', 'dark'].map((t) => <Badge key={t} tone={t}>{t}</Badge>)}
        </Row>
      </Block>

      <Block title="Stage tracker and pagination">
        <StageTracker steps={['Shopping', 'Reserved', 'Awaiting pickup', 'Collected']} current="Awaiting pickup" />
        <StageTracker className="mt-8" steps={['Shopping', 'Reserved', 'Awaiting pickup', 'Collected']} ended="Cancelled" />
        <Pagination className="mt-8" page={page} pages={5} onChange={setPage} />
      </Block>

      <Block title="Show more">
        <ShowMore shown={shown} total={40} loading={loadingMore} onMore={more} />
      </Block>

      <Block title="Carousel and lightbox">
        <Carousel label="Placeholder cars">
          {IMAGES.map((img, i) => (
            <Card key={img.src} interactive className="overflow-hidden">
              <button type="button" className="block w-full overflow-hidden" onClick={() => setLight(i)} aria-label={`Open ${img.alt}`}>
                <img className="ae-zoom block aspect-[4/3] w-full object-cover" src={img.src} alt="" />
              </button>
              <p className="p-4 text-sm">Slide {i + 1}</p>
            </Card>
          ))}
        </Carousel>
      </Block>

      <Block title="Overlays">
        <Row>
          <Button onClick={() => setModal(true)}>Open modal</Button>
          <Button variant="outline" onClick={() => setDrawer(true)}>Open drawer</Button>
          <Button variant="ghost" onClick={() => setLight(0)}>Open lightbox</Button>
        </Row>
      </Block>

      <Block title="Scroll reveal (instant with reduced motion)">
        <div className="grid gap-6 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Reveal key={i} delay={i * 60}><Card className="p-6">Revealed block {i + 1}</Card></Reveal>
          ))}
        </div>
      </Block>

      <Block title="On dark (night)" dark>
        <Row><Logo variant="lockup" size="lg" tone="dark" /><Logo size="lg" /></Row>
        <Row><SlantButton>Contact</SlantButton><SlantButton variant="onDark" arrow={false}>Outline on dark</SlantButton><Button variant="onDark">Rectangular on dark</Button></Row>
        <Row><Tag tone="onDark">Label on dark (accent-on-dark)</Tag><a href="#top" className="text-sm text-accent-on-dark underline">Link on dark</a></Row>
        <SectionTitle tone="dark" eyebrow="Dark section">Why AutoEdge</SectionTitle>
        <p className="mt-4 text-night-muted">Secondary text on night uses night-muted (9.0:1).</p>
      </Block>

      <Block title="Staff patterns (Phase 9a): stat cards, data table, empty state, display dates">
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard label="Units in stock" value={57} icon={Icons.Key} />
          <StatCard label="Revenue (month)" value="$312,450" hint="12 sales" icon={Icons.Wallet} tone="success" />
          <StatCard label="Pending service" value={5} icon={Icons.Wrench} tone="warning" />
        </div>
        <GalleryTable />
        <EmptyState title="No vehicles found" description="Try adjusting your filters." action={<SlantButton>Add vehicle</SlantButton>} />
        <p className="text-sm text-ink-muted">{formatDisplayDateTime('2026-11-28T11:53:00')} · {formatDisplayTime('09:00')}</p>
      </Block>

      <Block title="Central date util (form 1, naive UTC from the API)">
        <p className="ae-tabular text-sm">2026-11-26T12:19:59 → {formatApiDateTime('2026-11-26T12:19:59')} (your zone)</p>
      </Block>

      <Modal open={modal} onClose={() => setModal(false)} title="Send enquiry" eyebrow="Contact"
        description="Full-height sheet on phones, centred panel from 640px. Esc, Close or Cancel close it."
        onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('subject'); if (!v || String(v).trim().length < 3) setFormError('Subject must be at least 3 characters.'); else { setFormError(''); setModal(false); } }}
        footer={<><SlantButton variant="outline" arrow={false} onClick={() => setModal(false)}>Cancel</SlantButton><SlantButton type="submit">Send</SlantButton></>}>
        <div className="space-y-6">
          <Input name="subject" label="Subject" error={formError || undefined} />
          <Textarea label="Message" showCount maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
          <Checkbox label="I accept the privacy policy" />
          <Alert tone="info">Demo project — nothing is sent from the gallery.</Alert>
        </div>
      </Modal>
      <Toast open={toast} tone="success" title="Booking cancelled" onClose={() => setToast(false)}>
        Your booking fee was refunded to your demo wallet.
      </Toast>
      <Drawer open={drawer} onClose={() => setDrawer(false)} title="Filters"
        footer={<Button block onClick={() => setDrawer(false)}>Show results</Button>}>
        <div className="space-y-6">
          <Select label="Make" defaultValue=""><option value="">Any</option><option>Toyota</option></Select>
          <Select label="Fuel" defaultValue=""><option value="">Any</option><option>Petrol</option></Select>
        </div>
      </Drawer>
      <Lightbox open={light !== null} images={IMAGES} index={light ?? 0} onClose={() => setLight(null)} />
    </div>
  );
}
