import { useState } from "react";

const STEPS = [
  {
    number: "01",
    title: "Assess",
    description: "Three focused ChatB2K™ questions establish your goal, current activity and nutrition preferences.",
    weekOne: "Start with the 60-second assessment. Review the matched next step and the options relevant to your goal before committing.",
  },
  {
    number: "02",
    title: "Personalize",
    description: "Your answers are matched against ResoFit's existing programs, guidance and live equipment catalog.",
    weekOne: "Compare the recommended program and equipment options, then choose a practical starting route that fits your schedule.",
  },
  {
    number: "03",
    title: "Live it",
    description: "Use your selected pathway, available guides and CoachB2K™ support to build consistency.",
    weekOne: "Begin with your first planned session or setup step. Use the available guidance and contact CoachB2K™ when you need human support.",
  },
] as const;

export function HowItWorksStepper() {
  const [activeStep, setActiveStep] = useState(0);
  const active = STEPS[activeStep];

  return (
    <div className="mt-10">
      <div aria-label="How ResoFit works" className="grid gap-2 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <button
            key={step.number}
            type="button"
            aria-pressed={activeStep === index}
            onClick={() => setActiveStep(index)}
            className={`flex min-h-20 items-center gap-4 rounded-2xl border p-4 text-left transition focus-visible:outline-2 focus-visible:outline-gold ${activeStep === index ? "border-gold/60 bg-gold/[0.09] shadow-[0_12px_36px_rgba(212,175,55,.08)]" : "border-border/60 bg-background/60 hover:border-gold/35"}`}
          >
            <span className={`font-display text-3xl ${activeStep === index ? "text-gold" : "text-muted-foreground"}`}>{step.number}</span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-lg text-foreground">{step.title}</span>
              <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{step.description}</span>
            </span>
            <span className={`text-[10px] uppercase tracking-widest ${activeStep === index ? "text-gold" : "text-muted-foreground"}`}>{activeStep === index ? "Selected" : "View"}</span>
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-gold/20 bg-card/30 p-5 sm:p-6" aria-live="polite">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold">Week 1 preview · Step {active.number}</p>
        <h3 className="mt-2 font-display text-2xl">{active.title}: your next move</h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground">{active.weekOne}</p>
      </div>
    </div>
  );
}
