describe("privacy-minimal crash reporter", () => {
  const previousEnv = process.env.NODE_ENV;
  const previousBackend = process.env.REACT_APP_BACKEND_URL;
  const previousFetch = global.fetch;
  let reportCrash;
  let installCrashListeners;
  beforeEach(() => {
    jest.resetModules();
    process.env.NODE_ENV = "production";
    process.env.REACT_APP_BACKEND_URL = "https://backend.example.invalid";
    global.fetch = jest.fn().mockResolvedValue({});
    ({ reportCrash, installCrashListeners } = require("./crash-reporting"));
  });
  afterEach(() => {
    process.env.NODE_ENV = previousEnv;
    if (previousBackend === undefined) delete process.env.REACT_APP_BACKEND_URL;
    else process.env.REACT_APP_BACKEND_URL = previousBackend;
    global.fetch = previousFetch;
  });
  test("fixed code only; no credentials or referrer; duplicate reports suppressed", () => {
    reportCrash("render");
    reportCrash("render");
    reportCrash("private-fixture-token");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith("https://backend.example.invalid/api/ops/client-error", {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer",
      redirect: "error", cache: "no-store", keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: '{"code":"render"}',
    });
  });
  test("global listeners report only known codes, and can be removed", () => {
    const remove = installCrashListeners();
    window.dispatchEvent(new ErrorEvent("error", { message: "private-fixture" }));
    window.dispatchEvent(new Event("unhandledrejection"));
    remove();
    expect(fetch.mock.calls.map(([, options]) => JSON.parse(options.body).code))
      .toEqual(["runtime", "unhandled_rejection"]);
  });
  test("report failure does not throw or retry", () => {
    fetch.mockRejectedValue(new Error("network"));
    expect(() => reportCrash("render")).not.toThrow();
    reportCrash("render");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  test("insecure URL and development are not reported", () => {
    process.env.REACT_APP_BACKEND_URL = "http://backend.example.invalid";
    reportCrash("render");
    process.env.NODE_ENV = "development";
    process.env.REACT_APP_BACKEND_URL = "https://backend.example.invalid";
    reportCrash("runtime");
    expect(fetch).not.toHaveBeenCalled();
  });
});
