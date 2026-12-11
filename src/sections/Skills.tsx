import { useTranslation } from 'react-i18next';
import { AppWindow, BrainCircuit, Code, Database, Globe } from 'lucide-react';

const devicon = (name: string) => `/icons/${name}/${name}-original.svg`;

const skills = [
  {
    category: 'languages',
    icon: 'code-xml',
    items: [
      { name: 'Python', icon: devicon('python') },
      { name: 'R', icon: devicon('r') },
      { name: 'JavaScript', icon: devicon('javascript') },
      { name: 'SQL', icon: devicon('mysql') },
    ],
  },
  {
    category: 'frameworks',
    icon: 'globe',
    items: [
      { name: 'Next.js', icon: devicon('nextjs') },
      { name: 'Vite', icon: devicon('vite') },
      { name: 'React', icon: devicon('react') },
      { name: 'Node.js', icon: devicon('nodejs') },
      { name: 'FastAPI', icon: devicon('fastapi') },
      { name: 'Flask', icon: devicon('flask') },
      { name: 'HTML5', icon: devicon('html5') },
      { name: 'CSS3', icon: devicon('css3') },
    ],
  },
  {
    category: 'pythonLibs',
    icon: devicon('python'),
    items: [
      { name: 'Pandas', icon: devicon('pandas') },
      { name: 'NumPy', icon: devicon('numpy') },
      { name: 'Scikit-learn', icon: devicon('scikitlearn') },
      { name: 'Matplotlib', icon: devicon('matplotlib') },
      { name: 'Plotly', icon: devicon('plotly') },
    ],
  },
  {
    category: 'ml',
    icon: 'brain-circuit',
    items: [
      { name: 'TensorFlow', icon: devicon('tensorflow') },
      { name: 'Spyder', icon: devicon('spyder') },
    ],
  },
  {
    category: 'databases',
    icon: 'database',
    items: [
      { name: 'PostgreSQL', icon: devicon('postgresql') },
      { name: 'MySQL', icon: devicon('mysql') },
      { name: 'MongoDB', icon: devicon('mongodb') },
    ],
  },
  {
    category: 'others',
    icon: 'app-window',
    items: [
      { name: 'Git / GitHub', icon: devicon('github') },
      { name: 'Streamlit', icon: devicon('streamlit') },
      { name: 'Jupyter', icon: devicon('jupyter') },
      { name: 'VSCode', icon: devicon('vscode') },
    ],
  },
];

function CategoryIcon({ icon }: { icon: string }) {
  if (icon.startsWith('/')) {
    return <img src={icon} alt="" width={16} height={16} className="h-4 w-4" />;
  }
  if (icon === 'code-xml') return <Code className="h-4 w-4" />;
  if (icon === 'globe') return <Globe className="h-4 w-4" />;
  if (icon === 'brain-circuit') return <BrainCircuit className="h-4 w-4" />;
  if (icon === 'database') return <Database className="h-4 w-4" />;
  if (icon === 'app-window') return <AppWindow className="h-4 w-4" />;
  return null;
}

export default function Skills() {
  const { t } = useTranslation();
  return (
    <section id="skills" className="scroll-mt-28 pt-14">
      <h2 className="font-serif text-2xl text-paper">{t('skills.title')}</h2>
      <dl className="mt-5 divide-y divide-white/10 border-y border-white/10">
        {skills.map((cat) => (
          <div key={cat.category} className="grid gap-x-6 gap-y-2 py-3.5 sm:grid-cols-[11.5rem_1fr]">
            <dt className="flex items-center gap-2 text-[0.8rem] tracking-wide text-paper/60">
              <span className="text-teal/80">
                <CategoryIcon icon={cat.icon} />
              </span>
              {t(`skills.${cat.category}`)}
            </dt>
            <dd>
              <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
                {cat.items.map((item) => (
                  <li key={item.name} className="flex items-center gap-1.5 text-sm text-paper/85">
                    <img src={item.icon} alt="" width={16} height={16} className="h-4 w-4" />
                    {item.name}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
