export function setup(ctx) {
  if (typeof window.__spindleLineHeightCleanup === "function") {
    try {
      window.__spindleLineHeightCleanup();
    } catch (_) {}
  }

  document.querySelectorAll("#spindle-line-height-ui").forEach((el) => el.remove());

  const STORAGE_KEY = "spindle_chat_line_height_v2";
  const DEFAULT_CFG = {
    lineHeight: 1.85,
    paragraphGap: 0.85,
    sidePadding: 16,
    verticalPadding: 14,
    narrationColorEnabled: true,
    narrationColor: "#a1a1aa",
    dialogueColorEnabled: false,
    dialogueColor: "#f3f4f6"
  };

  function loadCfg() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!raw) return { ...DEFAULT_CFG };
      return {
        lineHeight: Number(raw.lineHeight) || DEFAULT_CFG.lineHeight,
        paragraphGap: raw.paragraphGap !== undefined ? Number(raw.paragraphGap) : DEFAULT_CFG.paragraphGap,
        sidePadding: raw.sidePadding !== undefined ? Number(raw.sidePadding) : DEFAULT_CFG.sidePadding,
        verticalPadding: raw.verticalPadding !== undefined ? Number(raw.verticalPadding) : DEFAULT_CFG.verticalPadding,
        narrationColorEnabled: raw.narrationColorEnabled !== undefined ? Boolean(raw.narrationColorEnabled) : DEFAULT_CFG.narrationColorEnabled,
        narrationColor: raw.narrationColor || DEFAULT_CFG.narrationColor,
        dialogueColorEnabled: raw.dialogueColorEnabled !== undefined ? Boolean(raw.dialogueColorEnabled) : DEFAULT_CFG.dialogueColorEnabled,
        dialogueColor: raw.dialogueColor || DEFAULT_CFG.dialogueColor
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

    const narrationRule = cfg.narrationColorEnabled
      ? `
      [data-message-id] em,
      [data-message-id] i,
      [class*="message" i] em,
      [class*="message" i] i,
      .prose em,
      .prose i,
      .slh-narration {
        color: ${cfg.narrationColor} !important;
        -webkit-text-fill-color: ${cfg.narrationColor} !important;
      }
    `
      : "";

    const dialogueRule = cfg.dialogueColorEnabled
      ? `
      .slh-dialogue {
        color: ${cfg.dialogueColor} !important;
        -webkit-text-fill-color: ${cfg.dialogueColor} !important;
      }
    `
      : "";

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

      ${narrationRule}
      ${dialogueRule}
    `;
  }

  function styleChatTextInRoot(rootNode) {
    if (!rootNode || !rootNode.querySelectorAll) return;

    const containers = rootNode.querySelectorAll('[data-message-id] p, [class*="message" i] p, .prose p');

    containers.forEach((pEl) => {
      if (pEl.closest("textarea, input, [contenteditable='true'], pre, code")) return;

      pEl.querySelectorAll("em, i").forEach((el) => {
        if (el.closest(".slh-dialogue, code, pre, a, button")) return;
        el.classList.add("slh-narration");
        if (currentCfg.narrationColorEnabled) {
          el.style.setProperty("color", currentCfg.narrationColor, "important");
        } else {
          el.style.removeProperty("color");
        }
      });

      pEl.querySelectorAll(".slh-narration").forEach((el) => {
        if (currentCfg.narrationColorEnabled) {
          el.style.setProperty("color", currentCfg.narrationColor, "important");
        } else {
          el.style.removeProperty("color");
        }
      });
      pEl.querySelectorAll(".slh-dialogue").forEach((el) => {
        if (currentCfg.dialogueColorEnabled) {
          el.style.setProperty("color", currentCfg.dialogueColor, "important");
        } else {
          el.style.removeProperty("color");
        }
      });

      if (!currentCfg.narrationColorEnabled && !currentCfg.dialogueColorEnabled) return;

      const walker = document.createTreeWalker(pEl, NodeFilter.SHOW_TEXT, null);
      const textNodes = [];
      let node;
      while ((node = walker.nextNode())) {
        if (!node.parentElement) continue;
        if (node.parentElement.closest(".slh-dialogue, .slh-narration, code, pre, a, button")) continue;
        if ((node.nodeValue || "").trim().length > 0) {
          textNodes.push(node);
        }
      }

      textNodes.forEach((tNode) => {
        const text = tNode.nodeValue || "";
        const regex = /("[^"\n]+?"|“[^”\n]+?”)/g;
        const frag = document.createDocumentFragment();
        let lastIdx = 0;
        let match;

        while ((match = regex.exec(text)) !== null) {
          if (match.index > lastIdx) {
            const narrSpan = document.createElement("span");
            narrSpan.className = "slh-narration";
            if (currentCfg.narrationColorEnabled) {
              narrSpan.style.setProperty("color", currentCfg.narrationColor, "important");
            }
            narrSpan.textContent = text.slice(lastIdx, match.index);
            frag.appendChild(narrSpan);
          }

          const dialSpan = document.createElement("span");
          dialSpan.className = "slh-dialogue";
          if (currentCfg.dialogueColorEnabled) {
            dialSpan.style.setProperty("color", currentCfg.dialogueColor, "important");
          }
          dialSpan.textContent = match[0];
          frag.appendChild(dialSpan);

          lastIdx = match.index + match[0].length;
        }

        if (lastIdx < text.length) {
          const tailSpan = document.createElement("span");
          tailSpan.className = "slh-narration";
          if (currentCfg.narrationColorEnabled) {
            tailSpan.style.setProperty("color", currentCfg.narrationColor, "important");
          }
          tailSpan.textContent = text.slice(lastIdx);
          frag.appendChild(tailSpan);
        }

        tNode.parentNode?.replaceChild(frag, tNode);
      });
    });
  }

  let currentCfg = loadCfg();
  applyLineHeightStyle(currentCfg);
  setTimeout(() => styleChatTextInRoot(document.body), 200);

  function createControlElement() {
    const container = document.createElement("div");
    container.id = "spindle-line-height-ui";
    container.style.padding = "14px";

    const rowStyle = "display: flex; justify-content: space-between; align-items: center; gap: 10px;";
    const btnGroupStyle = "display: flex; align-items: center; gap: 8px; flex-shrink: 0;";
    const btnStyle = "width: 32px; height: 32px; border-radius: 8px; border: 1px solid #4b5563; background: #1f2937; color: #fff; font-size: 16px; cursor: pointer;";
    const valStyle = "min-width: 46px; text-align: center; font-weight: 700; color: #c4b5fd; font-size: 13px;";
    const presetChipStyle = "width: 22px; height: 22px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.25); cursor: pointer; padding: 0;";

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
        <div style="font-size: 14px; font-weight: 700;">채팅 줄간격 · 여백 · 글자색 설정</div>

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

        <hr style="border: none; border-top: 1px solid rgba(255,255,255,0.1); margin: 2px 0;" />

        <!-- 지문(따옴표 밖 서술) 글자색 -->
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div style="${rowStyle}">
            <div>
              <div style="font-size: 13px; font-weight: 600;">지문 글자색 (따옴표 밖 서술)</div>
              <div style="font-size: 11px; color: #9ca3af;">묘사·행동 지문 텍스트 색상</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="slh-narr-enable" ${currentCfg.narrationColorEnabled ? "checked" : ""} style="width: 16px; height: 16px; accent-color: #8b5cf6; cursor: pointer;" />
              <input type="color" id="slh-narr-color" value="${currentCfg.narrationColor}" style="width: 34px; height: 28px; border: none; background: transparent; cursor: pointer;" />
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 11px; color: #9ca3af;">추천색:</span>
            <button type="button" class="slh-narr-preset" data-color="#a1a1aa" title="차분한 그레이" style="${presetChipStyle} background: #a1a1aa;"></button>
            <button type="button" class="slh-narr-preset" data-color="#94a3b8" title="슬레이트 블루" style="${presetChipStyle} background: #94a3b8;"></button>
            <button type="button" class="slh-narr-preset" data-color="#c4b5fd" title="소프트 라벤더" style="${presetChipStyle} background: #c4b5fd;"></button>
            <button type="button" class="slh-narr-preset" data-color="#d6d3d1" title="웜 아이보리" style="${presetChipStyle} background: #d6d3d1;"></button>
            <span id="slh-narr-hex" style="font-size: 11px; color: #d1d5db; margin-left: auto;">${currentCfg.narrationColor}</span>
          </div>
        </div>

        <!-- 대사("...") 글자색 -->
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div style="${rowStyle}">
            <div>
              <div style="font-size: 13px; font-weight: 600;">대사 글자색 ("큰따옴표")</div>
              <div style="font-size: 11px; color: #9ca3af;">따옴표 안의 대사 텍스트 강조색</div>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <input type="checkbox" id="slh-dial-enable" ${currentCfg.dialogueColorEnabled ? "checked" : ""} style="width: 16px; height: 16px; accent-color: #8b5cf6; cursor: pointer;" />
              <input type="color" id="slh-dial-color" value="${currentCfg.dialogueColor}" style="width: 34px; height: 28px; border: none; background: transparent; cursor: pointer;" />
            </div>
          </div>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 11px; color: #9ca3af;">추천색:</span>
            <button type="button" class="slh-dial-preset" data-color="#ffffff" title="퓨어 화이트" style="${presetChipStyle} background: #ffffff;"></button>
            <button type="button" class="slh-dial-preset" data-color="#fde68a" title="웜 샴페인" style="${presetChipStyle} background: #fde68a;"></button>
            <button type="button" class="slh-dial-preset" data-color="#bae6fd" title="스카이 민트" style="${presetChipStyle} background: #bae6fd;"></button>
            <button type="button" class="slh-dial-preset" data-color="#fbcfe8" title="소프트 로즈" style="${presetChipStyle} background: #fbcfe8;"></button>
            <span id="slh-dial-hex" style="font-size: 11px; color: #d1d5db; margin-left: auto;">${currentCfg.dialogueColor}</span>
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
    const narrEnableEl = container.querySelector("#slh-narr-enable");
    const narrColorEl = container.querySelector("#slh-narr-color");
    const narrHexEl = container.querySelector("#slh-narr-hex");
    const dialEnableEl = container.querySelector("#slh-dial-enable");
    const dialColorEl = container.querySelector("#slh-dial-color");
    const dialHexEl = container.querySelector("#slh-dial-hex");

    const update = () => {
      lhValEl.textContent = currentCfg.lineHeight.toFixed(2);
      pgValEl.textContent = currentCfg.paragraphGap.toFixed(2);
      sideValEl.textContent = `${currentCfg.sidePadding}px`;
      vertValEl.textContent = `${currentCfg.verticalPadding}px`;
      narrEnableEl.checked = currentCfg.narrationColorEnabled;
      narrColorEl.value = currentCfg.narrationColor;
      narrHexEl.textContent = currentCfg.narrationColor;
      dialEnableEl.checked = currentCfg.dialogueColorEnabled;
      dialColorEl.value = currentCfg.dialogueColor;
      dialHexEl.textContent = currentCfg.dialogueColor;

      saveCfg(currentCfg);
      applyLineHeightStyle(currentCfg);
      styleChatTextInRoot(document.body);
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

    narrEnableEl.addEventListener("change", () => {
      currentCfg.narrationColorEnabled = narrEnableEl.checked;
      update();
    });
    narrColorEl.addEventListener("input", () => {
      currentCfg.narrationColor = narrColorEl.value;
      currentCfg.narrationColorEnabled = true;
      update();
    });
    container.querySelectorAll(".slh-narr-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentCfg.narrationColor = btn.dataset.color;
        currentCfg.narrationColorEnabled = true;
        update();
      });
    });

    dialEnableEl.addEventListener("change", () => {
      currentCfg.dialogueColorEnabled = dialEnableEl.checked;
      update();
    });
    dialColorEl.addEventListener("input", () => {
      currentCfg.dialogueColor = dialColorEl.value;
      currentCfg.dialogueColorEnabled = true;
      update();
    });
    container.querySelectorAll(".slh-dial-preset").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentCfg.dialogueColor = btn.dataset.color;
        currentCfg.dialogueColorEnabled = true;
        update();
      });
    });

    container.querySelector("#slh-reset").addEventListener("click", () => {
      currentCfg = { ...DEFAULT_CFG };
      update();
    });

    return container;
  }

  // 다른 탭 버튼이 활성(보라색 밑줄/배경) 상태인지 정확히 판별해 '줄간격' 탭일 때만 UI를 유지
  function syncLineHeightTabUI() {
    const tabButtons = Array.from(document.querySelectorAll("button, [role='tab']")).filter((el) => {
      const txt = (el.textContent || "").trim();
      return txt === "줄간격";
    });

    if (tabButtons.length === 0) {
      document.getElementById("spindle-line-height-ui")?.remove();
      return;
    }

    const tabBtn = tabButtons[0];
    const tabBar = tabBtn.parentElement;
    if (!tabBar) return;

    // 같은 탭 바의 형제 탭들과 비교해 '줄간격' 탭이 실제로 선택되었는지 확인
    const siblings = Array.from(tabBar.children).filter((el) => el.tagName === "BUTTON" || el.getAttribute("role") === "tab");
    const isSelected = siblings.some((sib) => sib !== tabBtn)
      ? (() => {
          // 1. aria-selected / data-state 속성 우선
          if (tabBtn.getAttribute("aria-selected") === "true" || tabBtn.dataset.state === "active") return true;
          if (siblings.some((s) => s !== tabBtn && (s.getAttribute("aria-selected") === "true" || s.dataset.state === "active"))) {
            return false;
          }
          // 2. 선택된 탭만 가진 border-bottom-width(2px 이상) 또는 활성 색상/배경 비교
          const myStyle = window.getComputedStyle(tabBtn);
          const myBorderW = parseFloat(myStyle.borderBottomWidth) || 0;
          const myColor = myStyle.color;
          const otherColors = siblings.filter((s) => s !== tabBtn).map((s) => window.getComputedStyle(s).color);
          const hasUniqueColor = otherColors.length > 0 && !otherColors.includes(myColor);
          const hasActiveBorder = myBorderW >= 2 && myStyle.borderBottomColor !== "rgba(0, 0, 0, 0)" && myStyle.borderBottomColor !== "transparent";
          return hasActiveBorder || hasUniqueColor;
        })()
      : true;

    if (!isSelected) {
      document.getElementById("spindle-line-height-ui")?.remove();
      return;
    }

    if (document.getElementById("spindle-line-height-ui")) return;

    let modalRoot = tabBar.parentElement;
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

  let textStyleTimer = null;
  const observer = new MutationObserver(() => {
    syncLineHeightTabUI();
    clearTimeout(textStyleTimer);
    textStyleTimer = setTimeout(() => styleChatTextInRoot(document.body), 120);
  });
  observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  setTimeout(syncLineHeightTabUI, 150);

  const cleanup = () => {
    observer.disconnect();
    clearTimeout(textStyleTimer);
    document.getElementById("spindle-line-height-style")?.remove();
    document.querySelectorAll("#spindle-line-height-ui").forEach((el) => el.remove());
    if (typeof regCleanup === "function") regCleanup();
  };

  window.__spindleLineHeightCleanup = cleanup;
  if (typeof ctx?.onTeardown === "function") {
    ctx.onTeardown(cleanup);
  }
}
