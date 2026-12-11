import PageShell from '../components/PageShell';
import About from '../sections/About';

export default function AboutPage() {
  return (
    <PageShell current="about" titleKey="about.metaTitle">
      <About />
    </PageShell>
  );
}
