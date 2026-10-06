import { Converter } from "@/components/converter"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"
import { Hero } from "@/components/hero"
import { HowItWorks } from "@/components/how-it-works"
import { SupportedFormats } from "@/components/supported-formats"

export default function Home() {
  return (
    <>
      <Header />
      <main id="top" className="relative isolate flex-1">
        <div aria-hidden className="bg-hero-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem]" />
        <div aria-hidden className="bg-dot-grid pointer-events-none absolute inset-x-0 top-0 -z-10 h-[28rem]" />

        <Hero />
        <Converter />

        <div className="mt-24 space-y-20 pb-24 sm:mt-32">
          <HowItWorks />
          <SupportedFormats />
        </div>
      </main>
      <Footer />
    </>
  )
}
