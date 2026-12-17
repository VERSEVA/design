import './foundations.css';
import { ColorSection } from './ColorSection';
import { StatusSection } from './StatusSection';
import { DataSection } from './DataSection';
import { MaterialSection } from './MaterialSection';
import { RadiusSpacingSection } from './RadiusSpacingSection';
import { TypeSection } from './TypeSection';
import { MotionSection } from './MotionSection';
import { ContrastSection } from './ContrastSection';

// Grouped Tree-Rail sections; every final inner section id stays intact on the DOM
// so deep links (#color, #status, #data, #material, #radius, #type, #motion, #contrast) never drift.
export const SECTIONS: ReadonlyArray<{
  id: string;
  label: string;
  icon: string;
  children: ReadonlyArray<{ id: string; label: string }>;
}> = [
  {
    id: 'fd-color',
    label: 'Color & semantics',
    icon: 'fd-color',
    children: [
      { id: 'color', label: 'Color' },
      { id: 'status', label: 'Status' },
      { id: 'data', label: 'Data' },
    ],
  },
  {
    id: 'fd-material',
    label: 'Material & motion',
    icon: 'fd-material',
    children: [
      { id: 'material', label: 'Material' },
      { id: 'motion', label: 'Motion' },
    ],
  },
  {
    id: 'fd-scale',
    label: 'Scale & typography',
    icon: 'fd-scale',
    children: [
      { id: 'radius', label: 'Radius and spacing' },
      { id: 'type', label: 'Type' },
    ],
  },
  {
    id: 'fd-contrast',
    label: 'Contrast & gates',
    icon: 'fd-contrast',
    children: [
      { id: 'contrast', label: 'Contrast' },
    ],
  },
];

export function FoundationsPage() {
  return (
    <section className="page">
      <h1 className="display">Foundations</h1>
      <section className="fd-group" id="fd-color">
        <header className="cwb-sec-hd">
          <h2>Color &amp; semantics<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <ColorSection />
        <StatusSection />
        <DataSection />
      </section>
      <section className="fd-group" id="fd-material">
        <header className="cwb-sec-hd">
          <h2>Material &amp; motion<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <MaterialSection />
        <MotionSection />
      </section>
      <section className="fd-group" id="fd-scale">
        <header className="cwb-sec-hd">
          <h2>Scale &amp; typography<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <RadiusSpacingSection />
        <TypeSection />
      </section>
      <section className="fd-group" id="fd-contrast">
        <header className="cwb-sec-hd">
          <h2>Contrast &amp; gates<span className="sr-only"> · </span><span className="badge neutral">1</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <ContrastSection />
      </section>
    </section>
  );
}
