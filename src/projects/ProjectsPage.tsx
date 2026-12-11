import PageShell from '../components/PageShell';
import Projects from '../sections/Projects';

export default function ProjectsPage() {
  return (
    <PageShell current="projects" titleKey="projects.metaTitle">
      <Projects />
    </PageShell>
  );
}
