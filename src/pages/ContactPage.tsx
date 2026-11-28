import { motion } from "motion/react";
import { Mail, PenLine, Sparkles } from "lucide-react";
import { useNavigate } from "../router";

export default function ContactPage() {
  const navigate = useNavigate();
  return (
    <section className="shell py-24 sm:py-32">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mx-auto max-w-3xl"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">Contact</p>
        <h1 className="mt-4 font-display text-5xl font-semibold leading-[0.95] tracking-[-0.03em] text-ink sm:text-6xl">
          Say hello — or send a story.
        </h1>
        <p className="mt-6 text-[17px] leading-relaxed text-ink-soft">
          The Ink Home is an independent publication. We read every message, slowly, the way we
          read everything. Reach out for pitches, corrections, collaborations, or just to talk
          about a sentence that stayed with you.
        </p>

        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          <a
            href="mailto:hello@theinkhome.com"
            className="group rounded-2xl border border-line bg-paper p-6 transition-colors hover:border-ink"
          >
            <Mail className="h-5 w-5 text-ink-soft" />
            <h2 className="mt-4 font-display text-xl font-semibold text-ink">hello@theinkhome.com</h2>
            <p className="mt-2 text-[14px] text-ink-soft">General inquiries, pitches, and press.</p>
          </a>
          <button
            type="button"
            onClick={() => navigate("/desk")}
            className="group rounded-2xl border border-line bg-paper p-6 text-left transition-colors hover:border-ink"
          >
            <PenLine className="h-5 w-5 text-ink-soft" />
            <h2 className="mt-4 font-display text-xl font-semibold text-ink">The Desk</h2>
            <p className="mt-2 text-[14px] text-ink-soft">Draft your piece locally before you pitch.</p>
          </button>
        </div>

        <div className="mt-12 rounded-2xl border border-line bg-sunken p-6">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
            <Sparkles className="h-3.5 w-3.5" /> Response time
          </div>
          <p className="mt-3 text-[14.5px] leading-relaxed text-ink-soft">
            We reply within a week. If your message is a pitch, include a 200-word summary and
            why it belongs in The Ink Home. We never ask for exclusivity on first contact.
          </p>
        </div>
      </motion.div>
    </section>
  );
}
