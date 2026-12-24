/** First-party, best-effort crash reporting. Never serialize an Error or a URL. */
const crashCodes = new Set(["render", "runtime", "unhandled_rejection"]);
const reported = new Set();

export function reportCrash(code) {
  if (!crashCodes.has(code) || reported.has(code)) return;
  reported.add(code);
  const backend = process.env.REACT_APP_BACKEND_URL;
  if (process.env.NODE_ENV !== "production" || !backend) return;
  try {
    const url = new URL("/api/ops/client-error", backend);
    if (url.protocol !== "https:" || url.username || url.password) return;
    // No axios interceptor, cookies, referrer, URL, stack, IDs or user inputs.
    void fetch(url.href, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }).catch(() => {});
  } catch {
    // A diagnostic failure must never cause an application failure.
  }
}

export function installCrashListeners(target = window) {
  const onError = event => {
    if (event instanceof ErrorEvent) reportCrash("runtime");
  };
  const onRejection = () => reportCrash("unhandled_rejection");
  target.addEventListener("error", onError);
  target.addEventListener("unhandledrejection", onRejection);
  return () => {
    target.removeEventListener("error", onError);
    target.removeEventListener("unhandledrejection", onRejection);
  };
}
