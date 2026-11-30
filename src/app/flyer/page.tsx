import type { Metadata } from "next";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";
import { LogoMark } from "@/components/Logo";
import { DrivewayArt } from "@/components/DrivewayArt";
import { eventDate, money } from "@/lib/format";
import { isSampleEvent, siteUrl } from "@/lib/site";
import { FlyerToolbar } from "./FlyerToolbar";

export const metadata: Metadata = { title: "Host flyer", robots: { index: false } };

// Example used for the headline figure.
const EXAMPLE_CARS = 2;
const EXAMPLE_PRICE = 35;

export default async function FlyerPage({ searchParams }: { searchParams: Promise<{ venue?: string }> }) {
  const { venue: slug = "eden-park" } = await searchParams;
  const supabase = await createClient();
  const { data: venues } = await supabase.from("venues").select("id, slug, name, suburb").order("name");
  const venue = (venues ?? []).find((v) => v.slug === slug) ?? (venues ?? [])[0];

  const { data: rawEvents } = venue
    ? await supabase
        .from("events")
        .select("id, name, description, starts_at")
        .eq("venue_id", venue.id)
        .gte("starts_at", new Date().toISOString())
        .order("starts_at")
        .limit(20)
    : { data: [] };
  // Sample events never go on paper.
  const events = (rawEvents ?? []).filter((e) => !isSampleEvent(e)).slice(0, 4);
  const nights = events.length || 3;
  const example = EXAMPLE_CARS * EXAMPLE_PRICE * nights;

  // The QR code opens the host page with this venue preselected in the calculator.
  const target = `${siteUrl()}/become-a-host?venue=${venue?.slug ?? "eden-park"}&utm_source=flyer`;
  const qr = await QRCode.toString(target, { type: "svg", margin: 0, color: { dark: "#0f172a", light: "#ffffff" } });
  const shortUrl = `${siteUrl().replace(/^https?:\/\//, "")}/become-a-host`;
  const eventNames = [...new Set(events.map((e) => e.name))];

  return (
    <div className="bg-slate-100 px-4 py-8 print:bg-white print:p-0">
      <FlyerToolbar venues={(venues ?? []).map((v) => ({ slug: v.slug, name: v.name }))} venue={venue?.slug ?? ""} />

      <article className="flyer mx-auto flex h-[297mm] w-[210mm] flex-col overflow-hidden bg-white shadow-2xl print:shadow-none">
        <div className="relative h-[92mm] shrink-0">
          <DrivewayArt seed={`flyer-${venue?.slug}`} wide className="h-full w-full" />
          <div className="absolute left-[12mm] top-[10mm] flex items-center gap-2 rounded-full bg-white/95 py-1.5 pl-1.5 pr-4 shadow">
            <LogoMark size={30} />
            <span className="text-lg font-bold text-slate-900">Park<span className="text-brand">Up</span></span>
          </div>
        </div>

        <div className="flex flex-1 flex-col px-[14mm] pb-[12mm] pt-[10mm]">
          <p className="text-sm font-bold uppercase tracking-[0.15em] text-coral-600">Live near {venue?.name}?</p>
          <h2 className="mt-2 text-[34pt] font-extrabold leading-[1.02] tracking-tight text-slate-900">
            Your driveway could earn <span className="text-brand">{money(example)}</span>
            {eventNames.length ? <> during {eventNames.join(" & ")}.</> : <> on event nights.</>}
          </h2>
          <p className="mt-3 text-[11pt] text-slate-600">
            {EXAMPLE_CARS} cars × {money(EXAMPLE_PRICE)} × {nights} night{nights === 1 ? "" : "s"}. You set your own price.
          </p>

          {events.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-2">
              {events.map((e) => (
                <span key={e.id} className="rounded-full bg-coral-50 px-3 py-1 text-[10pt] font-semibold text-coral-800 ring-1 ring-coral-200">
                  {e.name} · {eventDate(e.starts_at)}
                </span>
              ))}
            </div>
          )}

          <div className="mt-7 grid grid-cols-3 gap-4">
            {[
              ["List it free", "A photo, a price and your rules. Takes a few minutes."],
              ["You approve", "Every booking is a request. See reviews first."],
              ["Address stays private", "Only shared with drivers you approve."],
            ].map(([t, d], i) => (
              <div key={t} className="rounded-2xl bg-slate-50 p-4">
                <span className="mb-2 grid h-7 w-7 place-items-center rounded-lg bg-brand text-[10pt] font-bold text-white">{i + 1}</span>
                <p className="text-[11pt] font-bold text-slate-900">{t}</p>
                <p className="mt-0.5 text-[9.5pt] leading-snug text-slate-600">{d}</p>
              </div>
            ))}
          </div>

          <div className="mt-auto flex items-center gap-6 rounded-3xl bg-gradient-to-r from-slate-900 to-teal-900 p-6 text-white">
            <div className="shrink-0 rounded-2xl bg-white p-3">
              <div className="h-[34mm] w-[34mm] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />
            </div>
            <div>
              <p className="text-[20pt] font-extrabold leading-tight">Scan to see what you could earn</p>
              <p className="mt-1 text-[11pt] text-teal-100">Or visit {shortUrl}</p>
              <p className="mt-3 text-[9pt] text-slate-300">ParkUp · driveway parking for Auckland events</p>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
