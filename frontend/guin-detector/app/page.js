import { Button } from "@/components/ui/button";
import { Beer, Timer, Camera, Trophy, ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";

const steps = [
  {
    number: "01",
    icon: Timer,
    title: "Time Your Sip",
    description: "Start the timer the moment the glass hits your lips. Every millisecond counts — a true Guinness master is deliberate.",
  },
  {
    number: "02",
    icon: Camera,
    title: "Snap the Glass",
    description: "Right after your sip, photograph the foam line against the Guinness harp. This is where legends are made.",
  },
  {
    number: "03",
    icon: Trophy,
    title: "Get Your Grade",
    description: "Our AI judges exactly where the foam split the 'G'. Did you nail the perfect split, or is it back to the bar?",
  },
];

const grades = [
  {
    grade: "A+",
    label: "Perfect Split",
    desc: "The foam hits the G dead center. Absolutely legendary.",
    emoji: "🏆",
    borderClass: "border-yellow-500/50",
    glowClass: "shadow-yellow-500/20",
  },
  {
    grade: "A",
    label: "Excellent",
    desc: "Nearly perfect. The pub is impressed.",
    emoji: "⭐",
    borderClass: "border-amber-400/50",
    glowClass: "shadow-amber-400/20",
  },
  {
    grade: "B",
    label: "Good Effort",
    desc: "Solid pour. A little more practice and you're there.",
    emoji: "🍀",
    borderClass: "border-emerald-500/50",
    glowClass: "shadow-emerald-500/20",
  },
  {
    grade: "C",
    label: "Keep Trying",
    desc: "Every Guinness is a lesson. Get back up there.",
    emoji: "😅",
    borderClass: "border-gray-500/50",
    glowClass: "shadow-gray-500/20",
  },
];

const tickerItems = [
  "🍺 Track every sip",
  "🎯 AI-powered scoring",
  "🏆 Compete with your pub",
  "🍀 Sláinte!",
  "☘️ The ultimate Irish challenge",
  "📊 Millisecond precision",
  "🍺 Track every sip",
  "🎯 AI-powered scoring",
  "🏆 Compete with your pub",
  "🍀 Sláinte!",
  "☘️ The ultimate Irish challenge",
  "📊 Millisecond precision",
];

export default function Home() {
  return (
    <main className="flex flex-col items-center min-h-screen bg-black text-white">

      {/* ── Hero ── */}
      <section className="w-full relative overflow-hidden">
        {/* Deep Irish pub gradient */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 20% 0%, #003d1a 0%, #000000 55%, #1a0800 100%)",
          }}
        />
        {/* Amber glow top-right */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500 rounded-full opacity-[0.07] blur-3xl" />
        {/* Green glow bottom-left */}
        <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-emerald-700 rounded-full opacity-[0.08] blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-4 py-24 md:py-36 text-center">
          {/* Irish tricolour stripe */}
          <div className="flex justify-center gap-2 mb-10">
            <div className="w-12 h-1.5 bg-[#169b62] rounded-full" />
            <div className="w-12 h-1.5 bg-white/50 rounded-full" />
            <div className="w-12 h-1.5 bg-[#ff883e] rounded-full" />
          </div>

          {/* Heading */}
          <div className="flex items-center justify-center gap-4 mb-5">
            <Beer className="h-14 w-14 text-[#FFC107] animate-float hidden sm:block" />
            <h1 className="text-6xl md:text-8xl font-black tracking-tight leading-none">
              Split The{" "}
              <span className="text-shimmer">G</span>
            </h1>
            <Beer
              className="h-14 w-14 text-[#FFC107] animate-float hidden sm:block"
              style={{ animationDelay: "1.5s" }}
            />
          </div>

          <p className="text-lg md:text-xl text-amber-300/80 font-semibold italic mb-5 tracking-wide">
             Guinness Challenge 🍀
          </p>

          <p className="text-base md:text-lg text-gray-400 max-w-2xl mx-auto mb-12 leading-relaxed">
            Can you sip a Guinness so precisely that the foam line splits the iconic&nbsp;
            <span className="text-white font-semibold">&lsquo;G&rsquo;</span> logo perfectly in two?
            Time your sip, snap the glass, and let AI be the judge.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/scan">
              <Button className="bg-[#FFC107] text-black hover:bg-[#ffd454] text-lg px-10 py-6 font-bold rounded-2xl shadow-lg shadow-amber-500/20 hover:shadow-amber-500/40 transition-all duration-200 w-full sm:w-auto">
                Take the Challenge
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/bar-wall">
              <Button
                variant="outline"
                className="bg-transparent text-white border-white/30 hover:bg-white/10 hover:border-white/60 text-lg px-10 py-6 rounded-2xl w-full sm:w-auto"
              >
                🏆 Bar Wall of Fame
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Ticker strip ── */}
      <div className="w-full bg-[#FFC107] text-black py-3 overflow-hidden">
        <div className="flex whitespace-nowrap animate-ticker">
          {tickerItems.map((item, i) => (
            <span key={i} className="text-sm font-bold mx-8 shrink-0">
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* ── How It Works ── */}
      <section className="w-full bg-[#080808] py-20 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-[#FFC107] text-xs font-bold uppercase tracking-[0.2em]">
              The Challenge
            </span>
            <h2 className="text-4xl md:text-5xl font-black mt-2">How It Works</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {steps.map((step, i) => (
              <div
                key={i}
                className="bg-[#111111] border border-white/8 rounded-2xl p-7 hover:border-[#FFC107]/40 hover:-translate-y-1 transition-all duration-300 group"
              >
                <div className="flex items-start gap-4 mb-5">
                  <span className="text-5xl font-black text-white/8 leading-none select-none tabular-nums group-hover:text-[#FFC107]/20 transition-colors">
                    {step.number}
                  </span>
                  <div className="bg-[#FFC107]/10 border border-[#FFC107]/20 rounded-xl p-3 group-hover:bg-[#FFC107]/20 transition-colors">
                    <step.icon className="h-7 w-7 text-[#FFC107]" />
                  </div>
                </div>
                <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                <p className="text-gray-500 leading-relaxed text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Grading System ── */}
      <section className="w-full py-20 px-4 bg-black">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-14">
            <span className="text-[#FFC107] text-xs font-bold uppercase tracking-[0.2em]">
              Scoring
            </span>
            <h2 className="text-4xl md:text-5xl font-black mt-2">What&apos;s Your Grade?</h2>
            <p className="text-gray-500 mt-3 max-w-xl mx-auto text-sm md:text-base">
              Our AI scores your foam line with pixel-level precision.
              Think you&apos;ve got what it takes for an&nbsp;
              <span className="text-[#FFC107] font-bold">A+</span>?
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {grades.map(({ grade, label, desc, emoji, borderClass, glowClass }) => (
              <div
                key={grade}
                className={`bg-[#0d0d0d] border ${borderClass} rounded-2xl p-5 text-center shadow-lg ${glowClass} hover:-translate-y-1 transition-all duration-300`}
              >
                <div className="text-3xl mb-3">{emoji}</div>
                <div
                  className="text-5xl font-black text-[#FFC107] mb-1"
                  style={{ fontFamily: "Georgia, serif" }}
                >
                  {grade}
                </div>
                <div className="font-bold text-sm text-white mb-2">{label}</div>
                <div className="text-xs text-gray-600 leading-snug">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA — Irish pub vibe ── */}
      <section className="w-full relative overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 70% 80% at 50% 50%, #004d20 0%, #000000 70%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "url('https://www.transparenttextures.com/patterns/brick-wall.png')",
          }}
        />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-1 bg-gradient-to-r from-transparent via-[#FFC107]/40 to-transparent" />

        <div className="relative max-w-3xl mx-auto px-4 py-28 text-center">
          <div className="text-7xl mb-6 animate-float inline-block">🍺</div>
          <h2 className="text-4xl md:text-5xl font-black mb-4 leading-tight">
            Ready for the{" "}
            <span className="text-[#FFC107]">craic?</span>
          </h2>
          <p className="text-gray-400 text-base md:text-lg mb-10 max-w-xl mx-auto leading-relaxed">
            Join bars across Ireland and beyond. Every sip is a score.
            Every score tells a story. Sláinte! 🍀
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/scan">
              <Button className="bg-[#FFC107] text-black hover:bg-[#ffd454] text-lg px-10 py-6 font-bold rounded-2xl shadow-lg shadow-amber-500/20 hover:shadow-amber-500/40 transition-all duration-200 w-full sm:w-auto">
                Start Your Challenge
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/bar-wall">
              <Button
                variant="outline"
                className="bg-transparent text-white border-white/30 hover:bg-white/10 hover:border-white/60 text-lg px-10 py-6 rounded-2xl w-full sm:w-auto"
              >
                <MapPin className="mr-2 h-5 w-5" />
                Find Your Bar
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
