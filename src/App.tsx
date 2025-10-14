import "./styles/glass.css";
import Ask from "./pages/Ask";

export default function App() {
  return (
    <div className="hero-wrap">
      {/* Brand nằm ngoài card, đè lên nền */}
      <div className="brand">Metro HCMC</div>
      <div className="hero-overlay" />
      <section className="hero-card">
        <Ask />
      </section>
    </div>
  );
}
