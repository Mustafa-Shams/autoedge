// GENERATED from packages/ by packages/sync.mjs. Do not edit here; edit the source and re-run the sync.
/*
 * Dev-only component gallery at /__ui. Loaded only when import.meta.env.DEV is true, so production builds
 * contain no trace of it (verified by searching the build output for AE_UI_GALLERY_MARKER).
 * Images are generated SVG placeholders, not photos.
 */
import { useState } from 'react';
import {
  Badge, Button, Card, Carousel, Checkbox, Drawer, IconButton, Icons, Input, Lightbox, MenuSquare, Modal,
  Pagination, Reveal, SectionTitle, Select, ShowMore, Skeleton, SkeletonCard, SlantButton, Spinner, StageTracker,
  Tag, TextLink, Textarea, Logo, LogoLoader,
} from '../ui/kit';
import { formatApiDateTime } from '../utils/apiDate';

const AE_UI_GALLERY_MARKER = 'AE_UI_GALLERY_MARKER';

const COLORS = ['paper', 'surface', 'ink', 'ink-muted', 'line', 'night', 'night-2', 'night-muted', 'accent',
  'accent-hover', 'accent-on-dark', 'stripe', 'focus', 'success', 'warning', 'danger', 'info'];
const STATES = [undefined, 'hover', 'focus'];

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

export default function UiGallery() {
  const [modal, setModal] = useState(false);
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

      <Block title="Slanted primary button (green bar rises and aligns on hover)">
        {STATES.map((s) => (
          <Row key={s || 'default'} label={s || 'default'}><SlantButton state={s}>Book test drive</SlantButton></Row>
        ))}
        <Row label="disabled"><SlantButton disabled>Send</SlantButton></Row>
        <Row label="loading"><SlantButton loading>Show more</SlantButton></Row>
        <Row label="as link"><SlantButton as="a" href="#top">Go to showroom</SlantButton></Row>
        <Row label="with arrow"><SlantButton arrow>Read more</SlantButton></Row>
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
        <Row><SlantButton>Contact</SlantButton><SlantButton state="hover">Hover</SlantButton><SlantButton disabled>Disabled</SlantButton><SlantButton loading>Show more</SlantButton><Button variant="onDark">Outline on dark</Button></Row>
        <Row><Tag tone="onDark">Label on dark (accent-on-dark)</Tag><a href="#top" className="text-sm text-accent-on-dark underline">Link on dark</a></Row>
        <SectionTitle tone="dark" eyebrow="Dark section">Why AutoEdge</SectionTitle>
        <p className="mt-4 text-night-muted">Secondary text on night uses night-muted (9.0:1).</p>
      </Block>

      <Block title="Central date util (form 1, naive UTC from the API)">
        <p className="ae-tabular text-sm">2026-11-26T12:19:59 → {formatApiDateTime('2026-11-26T12:19:59')} (your zone)</p>
      </Block>

      <Modal open={modal} onClose={() => setModal(false)} title="Send enquiry" eyebrow="Contact"
        footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancel</Button><SlantButton onClick={() => setModal(false)}>Send</SlantButton></>}>
        <div className="space-y-6">
          <Input label="Subject" />
          <Textarea label="Message" />
          <Checkbox label="I accept the privacy policy" />
        </div>
      </Modal>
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
