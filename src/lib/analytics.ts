type AnalyticsParameter = string | number | boolean;

export function trackGa4Event(event: string, parameters: Record<string, AnalyticsParameter> = {}) {
  const win = window as typeof window & {
    dataLayer?: unknown[];
    gtag?: (command: "event", name: string, parameters: Record<string, AnalyticsParameter>) => void;
  };
  const send: NonNullable<typeof win.gtag> = win.gtag ?? function () {
    // Match the Arguments object queued by the gtag loader.
    // eslint-disable-next-line prefer-rest-params
    (win.dataLayer ??= []).push(arguments);
  };
  send("event", event, parameters);
}

// Calculators and the quiz share the same direct GA4 tag and queue.
export const trackAnalyticsEvent = trackGa4Event;
