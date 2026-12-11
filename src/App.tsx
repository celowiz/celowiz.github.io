import Navbar from './components/Navbar';
import Hero from './components/Hero';
import './i18n';

/** A home é só o hero animado com a navbar; o conteúdo mora em /about/, /projects/ e /books/. */
function App() {
  return (
    <div className="bg-ink">
      <Navbar />
      <Hero />
    </div>
  );
}

export default App;
