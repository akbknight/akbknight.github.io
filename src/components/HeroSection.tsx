"use client";

import { motion } from "framer-motion";
import { FileText, Linkedin, Github, Mail, ArrowDown } from "lucide-react";

interface HeroSectionProps {
  onOpenResume: () => void;
}

const EVIDENCE = [
  {
    metric: "1,200 to 1,500",
    label: "Daily visa requests processed",
    org: "U.S. Embassy New Delhi",
    badge: "Recognized by the U.S. Ambassador",
    detail:
      "Built a visa-demand forecasting dashboard that consular managers used to plan staff leave and redeploy staff during seasonal peaks. Daily processing rose about 25% over the next three months.",
  },
  {
    metric: "12M+ records",
    label: "U.S. bankruptcy court data",
    org: "American InfoSource (client: Capital One)",
    badge: "Java ETL to AWS S3",
    detail:
      "Built Java pipelines that parsed bankruptcy court records into structured fields and delivered them to AWS S3, so Capital One had timely bankruptcy status on its customers.",
  },
  {
    metric: "2 schools",
    label: "Moved online during COVID-19",
    org: "MS Star Computers",
    badge: "Flutter app, grades 1 to 12",
    detail:
      "Led development of a Flutter learning app with Google and Zoom APIs, so students and teachers joined classes in the app instead of through WhatsApp links.",
  },
];

export const HeroSection = ({ onOpenResume }: HeroSectionProps) => {
  return (
    <section id="overview" className="pt-10 pb-16 sm:pb-20 border-b border-zinc-200/80 dark:border-white/[0.08]">
      {/* Target Role & Availability Badge */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-sky-500/25 bg-sky-500/10 text-sky-800 dark:text-sky-300 text-xs font-mono-code font-medium mb-6"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
        <span>Targeting BI, Data Analytics &amp; Operations Roles · Available June 1, 2027</span>
      </motion.div>

      {/* Main Headline & Positioning */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.04 }}
        className="space-y-4 max-w-3xl"
      >
        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-zinc-900 dark:text-white leading-[1.14]">
          Building reliable data pipelines, forecasting models, and decision tools.
        </h1>

        <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 leading-relaxed font-normal pt-1 text-pretty">
          STEM MBA candidate at American University's Kogod School of Business. Before that, I built demand-forecasting dashboards at the U.S. Embassy in New Delhi and Java data pipelines for bankruptcy court records used by Capital One.
        </p>
      </motion.div>

      {/* Action CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.08 }}
        className="flex flex-wrap items-center gap-3 pt-6 pb-12"
      >
        <a
          href="#work"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-medium text-sm transition-all shadow-xs active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <span>Explore selected work</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </a>

        <button
          type="button"
          onClick={onOpenResume}
          aria-label="View résumé"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-300 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 text-sm font-medium transition-all active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <FileText className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <span>View résumé</span>
        </button>

        <div className="flex items-center gap-1 sm:ml-2">
          <a
            href="https://www.linkedin.com/in/akshaykumardl/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="LinkedIn profile"
            className="p-2.5 rounded-lg text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Linkedin className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </a>
          <a
            href="https://github.com/akbknight"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile"
            className="p-2.5 rounded-lg text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Github className="w-4 h-4" />
          </a>
          <a
            href="mailto:ak8335a@american.edu"
            aria-label="Email Akshay Kumar"
            className="p-2.5 rounded-lg text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          </a>
        </div>
      </motion.div>

      {/* 3 Concrete Evidence Proof Points */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, delay: 0.12 }}
        className="grid grid-cols-1 md:grid-cols-3 gap-4"
      >
        {EVIDENCE.map((item, idx) => (
          <div
            key={idx}
            className="card-surface p-5 sm:p-6 rounded-2xl flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-[10px] font-mono-code font-semibold px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-400 border border-sky-500/20">
                  {item.badge}
                </span>
                <span className="text-[11px] font-mono-code text-zinc-500 dark:text-zinc-400">
                  {item.org}
                </span>
              </div>
              <div className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white mb-2 tabular-nums">
                {item.metric}
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed font-normal">
                {item.detail}
              </p>
            </div>
          </div>
        ))}
      </motion.div>
    </section>
  );
};
