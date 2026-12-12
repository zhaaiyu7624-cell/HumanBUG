(() => {
  "use strict";

  const decodedPath = (() => {
    try { return decodeURIComponent(location.pathname); }
    catch { return location.pathname; }
  })();

  // The only nested HTML pages are the 32 diagnostic reports.
  // Resolve the GitHub Pages project root without assuming the account-domain root.
  const reportMarker = "/诊断报告/";
  const reportAt = decodedPath.lastIndexOf(reportMarker);
  const rootPath = reportAt >= 0
    ? decodedPath.slice(0, reportAt + 1)
    : decodedPath.slice(0, decodedPath.lastIndexOf("/") + 1);
  const rootUrl = new URL(encodeURI(rootPath || "/"), location.href);
  const currentPath = decodedPath.startsWith(rootPath)
    ? decodedPath.slice(rootPath.length)
    : decodedPath.split("/").pop();

  let fallback = new Map();
  let persistent;
  try { persistent = window.sessionStorage; } catch {}
  const storage = {
    getItem(key) {
      try { return persistent ? persistent.getItem(key) : (fallback.get(key) ?? null); }
      catch { return fallback.get(key) ?? null; }
    },
    setItem(key, value) {
      const text = String(value);
      try {
        if (persistent) persistent.setItem(key, text);
        else fallback.set(key, text);
      } catch {
        fallback.set(key, text);
        throw new Error("浏览器无法保存本地数据，请检查存储空间或隐私设置。");
      }
    },
    removeItem(key) {
      try { if (persistent) persistent.removeItem(key); } catch {}
      fallback.delete(key);
    }
  };

  function resolve(target, from = currentPath) {
    const fromUrl = new URL(encodeURI(from || "index.html"), rootUrl);
    return new URL(target, fromUrl).href;
  }

  const offline = {
    storage,
    path: currentPath.split("?")[0],
    search: location.search,
    asset(name) {
      return new URL(encodeURI(name), rootUrl).href;
    },
    assign(target) {
      location.assign(resolve(target));
    },
    replace(target) {
      location.replace(resolve(target));
    },
    reload() {
      location.reload();
    },
    embed(frame, target) {
      frame.src = resolve(target);
    }
  };

  window.offline = offline;
  window.HBUGRuntime = {rootUrl: rootUrl.href, resolve};
})();
