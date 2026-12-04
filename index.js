export function setup(ctx) {
  if (typeof window.__spindleLineHeightCleanup === "function") {
    try {
      window.__spindleLineHeightCleanup();
    } catch (_) {}
  }

  const STORAGE_KEY = "spindle_chat_line_height_v1";
  const DEFAULT_CFG = {
    lineHeight: 1.85,
    paragraphGap: 0.85,
    sidePadding: 16,
    verticalPadding: 14
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return {
        lineHeight: Number(raw?.lineHeight) || DEFAULT_CFG.lineHeight,
        paragraphGap: raw?.paragraphGap !== undefined ? Number(raw.paragraphGap) : DEFAULT_CFG.paragraphGap,
        sidePadding: raw?.sidePadding !== undefined ? Number(raw.sidePadding) : DEFAULT_CFG.sidePadding,
        verticalPadding: raw?.verticalPadding !== undefined ? Number(raw.verticalPadding) : DEFAULT_CFG.verticalPadding
      };
    } catch (_) {
      return { ...DEFAULT_CFG };
    }
  }

  function saveCfg(cfg) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch (_) {}
  }

  function applyLineHeightStyle(cfg) {
    let styleEl = document.getElementById("spindle-line-height-style");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "spindle-line-height-style";
      document.head.appendChild(styleEl);
    }

    styleEl.textContent = `
      /* 줄간격 및 문단(엔터) 간격 */
      [data-message-id] p,
      [class*="message" i] p,
      .prose p {
        line-height: ${cfg.lineHeight} !important;
        margin-bottom: ${cfg.paragraphGap}em !important;
      }
      [data-message-id] p:last-child,
      [class*="message" i] p:last-child,
      .prose p:last-child {
        margin-bottom: 0 !important;
      }

      /* 채팅 메시지 블록 상하좌우 여백 */
      [data-message-id],
      article[class*="message" i],
      div[class*="message-item" i],
      div[class*="chat-message" i] {
        padding-left: ${cfg.sidePadding}px !important;
        padding-right: ${cfg.sidePadding}px !important;
        padding-top: ${cfg.verticalPadding}px !important;
        padding-bottom: ${cfg.verticalPadding}px !important;
      }
    `;
  }

  let currentCfg = loadCfg();
  applyLineHeightStyle(currentCfg);

  function createControlElement() {
    const container = document.createElement("div");
    container.id = "spindle-line-height-ui";
    container.style.padding = "14px";

    const rowStyle = "display: flex; justify-content: space-between; align-items: center; gap: 10px;";
    const btnGroupStyle = "display: flex; align-items: center; gap: 8px; flex-shrink: 0;";
    const btnStyle = "width: 32px; height: 32px; border-radius: 8px; border: 1px solid #4b5563; background: #1f2937; color: #fff; font-size: 16px; cursor: pointer;";
    const valStyle = "min-width: 46px; text-align: center; font-weight: 700; color: #c4b5fd; font-size: 13px;";

    container.innerHTML = `
      <div style="
        padding: 16px;
        border-radius: 14px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid rgba(255, 255, 255, 0.12);
        font-family: -apple-system, BlinkMacSystemFont, sans-serif;
        color: #f3f4f6;
        display: flex;
        flex-direction: column;
        gap: 16px;
      ">
        <div style="font-size: 14px; font-weight: 700;">채팅 줄간격 · 여백 설정</div>

        <div style="${rowStyle}">
          <div>
            <div style="font-size: 13px; font-weight: 600;">줄간격 (Line Height)</div>
            <div style="font-size: 11px; color: #9ca3af;">순정 기본 약 1.55 / 추천 1.8~2.0</div>
          </div>
          <div style="${btnGroupStyle}">
            <button type="button" id="slh-lh-minus" style="${btnStyle}">-</button>
            <span id="slh-lh-val" style="${valStyle}">${currentCfg.lineHeight.toFixed(2)}</span>
            <button type="button" id="slh-lh-plus" style="${btnStyle}">+</button>
          </div>
        </div>

        <div style="${rowStyle}">
          <div>
            <div style="font-size: 13px; font-weight: 600;">문단 간격 (엔터 여백)</div>
            <div style="font-size: 11px; color: #9ca3af;">문단과 문단 사이 간격 (em)</div>
          </div>
          <div style="${btnGroupStyle}">
            <button type="button" id="slh-pg-minus" style="${btnStyle}">-</button>
            <span id="slh-pg-val" style="${valStyle}">${currentCfg.paragraphGap.toFixed(2)}</span>
            <button type="button" id="slh-pg-plus" style="${btnStyle}">+</button>
          </div>
        </div>

        <div style="${rowStyle}">
          <div>
            <div style="font-size: 13px; font-weight: 600;">좌우 여백 (가로 안쪽 여백)</div>
            <div style="font-size: 11px; color: #9ca3af;">양옆 여백 크기 (px)</div>
          </div>
          <div style="${btnGroupStyle}">
            <button type="button" id="slh-side-minus" style="${btnStyle}">-</button>
            <span id="slh-side-val" style="${valStyle}">${currentCfg.sidePadding}px</span>
            <button type="button" id="slh-side-plus" style="${btnStyle}">+</button>
          </div>
        </div>

        <div style="${rowStyle}">
          <div>
            <div style="font-size: 13px; font-weight: 600;">상하 여백 (세로 안쪽 여백)</div>
            <div style="font-size: 11px; color: #9ca3af;">메시지 위아래 여백 크기 (px)</div>
          </div>
          <div style="${btnGroupStyle}">
            <button type="button" id="slh-vert-minus" style="${btnStyle}">-</button>
            <span id="slh-vert-val" style="${valStyle}">${currentCfg.verticalPadding}px</span>
            <button type="button" id="slh-vert-plus" style="${btnStyle}">+</button>
          </div>
        </div>

        <button type="button" id="slh-reset" style="
          padding: 9px 0; border-radius: 9px; border: 1px solid #4b5563;
          background: transparent; color: #d1d5db; font-size: 12px; cursor: pointer;
        ">기본 추천값으로 초기화</button>
      </div>
    `;

    const lhValEl = container.querySelector("#slh-lh-val");
    const pgValEl = container.querySelector("#slh-pg-val");
    const sideValEl = container.querySelector("#slh-side-val");
    const vertValEl = container.querySelector("#slh-vert-val");

    const update = () => {
      lhValEl.textContent = currentCfg.lineHeight.toFixed(2);
      pgValEl.textContent = currentCfg.paragraphGap.toFixed(2);
      sideValEl.textContent = `${currentCfg.sidePadding}px`;
      vertValEl.textContent = `${currentCfg.verticalPadding}px`;
      saveCfg(currentCfg);
      applyLineHeightStyle(currentCfg);
    };

    container.querySelector("#slh-lh-minus").addEventListener("click", () => {
      currentCfg.lineHeight = Math.max(1.2, Math.round((currentCfg.lineHeight - 0.05) * 100) / 100);
      update();
    });
    container.querySelector("#slh-lh-plus").addEventListener("click", () => {
      currentCfg.lineHeight = Math.min(3.0, Math.round((currentCfg.lineHeight + 0.05) * 100) / 100);
      update();
    });
    container.querySelector("#slh-pg-minus").addEventListener("click", () => {
      currentCfg.paragraphGap = Math.max(0, Math.round((currentCfg.paragraphGap - 0.05) * 100) / 100);
      update();
    });
    container.querySelector("#slh-pg-plus").addEventListener("click", () => {
      currentCfg.paragraphGap = Math.min(2.5, Math.round((currentCfg.paragraphGap + 0.05) * 100) / 100);
      update();
    });
    container.querySelector("#slh-side-minus").addEventListener("click", () => {
      currentCfg.sidePadding = Math.max(4, currentCfg.sidePadding - 2);
      update();
    });
    container.querySelector("#slh-side-plus").addEventListener("click", () => {
      currentCfg.sidePadding = Math.min(60, currentCfg.sidePadding + 2);
      update();
    });
    container.querySelector("#slh-vert-minus").addEventListener("click", () => {
      currentCfg.verticalPadding = Math.max(4, currentCfg.verticalPadding - 2);
      update();
    });
    container.querySelector("#slh-vert-plus").addEventListener("click", () => {
      currentCfg.verticalPadding = Math.min(48, currentCfg.verticalPadding + 2);
      update();
    });
    container.querySelector("#slh-reset").addEventListener("click", () => {
      currentCfg = { ...DEFAULT_CFG };
      update();
    });

    return container;
  }

  function injectIfLineHeightTabActive() {
    if (document.getElementById("spindle-line-height-ui")) return;

    const tabButtons = Array.from(document.querySelectorAll("button, [role='tab']")).filter((el) => {
      const txt = (el.textContent || "").trim();
      return txt === "줄간격";
    });
    if (tabButtons.length === 0) return;

    const tabBtn = tabButtons[0];
    const isSelected =
      tabBtn.getAttribute("aria-selected") === "true" ||
      tabBtn.dataset.state === "active" ||
      /active|selected|border-purple|border-violet|border-primary/i.test(tabBtn.className || "") ||
      window.getComputedStyle(tabBtn).borderBottomColor !== "rgba(0, 0, 0, 0)";

    if (!isSelected) return;

    let modalRoot = tabBtn.parentElement;
    while (modalRoot && modalRoot !== document.body) {
      const r = modalRoot.getBoundingClientRect();
      if (r.height > 300 && r.width > 260) break;
      modalRoot = modalRoot.parentElement;
    }
    if (!modalRoot) return;

    const tabBottom = tabBtn.getBoundingClientRect().bottom;
    const candidates = Array.from(modalRoot.querySelectorAll("div")).filter((div) => {
      const r = div.getBoundingClientRect();
      return (
        r.top >= tabBottom - 4 &&
        r.height >= 150 &&
        r.width >= 240 &&
        (div.innerText || "").trim().length === 0
      );
    });

    if (candidates.length > 0) {
      const targetBody = candidates[candidates.length - 1];
      targetBody.appendChild(createControlElement());
    }
  }

  let regCleanup = null;
  if (typeof ctx?.ui?.registerSettingsTab === "function") {
    regCleanup = ctx.ui.registerSettingsTab({
      id: "chat_line_height_settings",
      title: "줄간격",
      onMount: (el) => {
        if (el && typeof el.appendChild === "function" && !el.querySelector("#spindle-line-height-ui")) {
          el.appendChild(createControlElement());
        }
      },
      mount: (el) => {
        const ui = createControlElement();
        if (el && typeof el.appendChild === "function" && !el.querySelector("#spindle-line-height-ui")) {
          el.appendChild(ui);
        }
        return ui;
      },
      render: (el) => {
        const ui = createControlElement();
        if (el && typeof el.appendChild === "function" && !el.querySelector("#spindle-line-height-ui")) {
          el.appendChild(ui);
        }
        return ui;
      }
    });
  }

  const observer = new MutationObserver(() => {
    injectIfLineHeightTabActive();
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  setTimeout(injectIfLineHeightTabActive, 150);

  const cleanup = () => {
    observer.disconnect();
    document.getElementById("spindle-line-height-style")?.remove();
    document.getElementById("spindle-line-height-ui")?.remove();
    if (typeof regCleanup === "function") regCleanup();
  };

  window.__spindleLineHeightCleanup = cleanup;
  if (typeof ctx?.onTeardown === "function") {
    ctx.onTeardown(cleanup);
  }
}
