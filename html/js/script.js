"use strict";

const counterBoard = document.querySelector("#counter-board");

document.addEventListener("DOMContentLoaded", () => {
  const counterStates = JSON.parse(localStorage.getItem("counterStates"));
  if (!counterStates) return;
  const insertAnchor = document.querySelector("#add-counter");
  counterStates.forEach(({ title, count }) => {
    counterBoard.insertBefore(createCounterElement(title, count), insertAnchor);
  });
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return;
  const counterStates = Array.from(document.querySelectorAll(".counter"))
    .map((counterElm) => {
      const title = counterElm.querySelector(".title input").value;
      const count = counterElm.querySelector("input.display").valueAsNumber;
      return { title, count }
    });

  localStorage.setItem("counterStates", JSON.stringify(counterStates));
});

document.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (!button) return;

  if (button.closest("header")) handleHeaderButtonClick(button);
  else if (button.closest("main")) handleMainButtonClick(button);
});

document.addEventListener("keydown", (e) => {
  const el = new Set(["Shift", "Control", "Meta", "Alt"]);
  if (el.has(e.key)) {
    e.stopPropagation();
    return;
  }

  // inputへの入力時制御
  if (e.target.matches("input")) {
    if ("()[]/\\".includes(e.key)) {
      e.stopPropagation();
      e.preventDefault();
    }
    return;
  }

  const key = keyCode(e);

  const preventKeys = new Set([
    "TAB", "Shift:TAB", //tabindex面倒なのでイベントを抑制
    "Ctrl:A", "Ctrl:C", "Ctrl:X", // コピー・範囲選択系抑制
    "ARROWUP", "ARROWDOWN", "ARROWLEFT", "ARROWRIGHT" // スクロール抑制
  ]);

  if (preventKeys.has(key)) {
    e.preventDefault();
  }

  // 文字入力中以外最優先で実行されるコマンド群
  const keyActions = {
    "Shift:P": () => document.querySelector("#preset-toggle-button").click(),
    "Shift:R": () => document.querySelector("#delete-all-counters").click()
  };

  if (key in keyActions) {
    keyActions[key]();
    e.stopPropagation();
    e.preventDefault();
  }
}, { capture: true });

enableDragSort();

document.querySelector("dialog").addEventListener("close", (e) => {
  e.currentTarget.querySelector("form").replaceChildren();
});

document.querySelector("dialog > form").addEventListener("submit", (e) => {
  const form = new FormData(e.target);
  const fieldset = e.target.querySelector("fieldset");
  switch (fieldset?.id) {
    case "preset-name":
      console.log(form.get("name"));
      break;
    default: break;
  }
});

document.addEventListener("focus", (e) => {
  if (!e.target.matches("input")) return;
  e.target.dataset.previousTitle = e.target.value;
}, { capture: true });

document.addEventListener("blur", (e) => {
  if (!e.target.matches("input")) return;
  delete e.target.dataset.previousTitle;
}, { capture: true });

counterBoard.addEventListener("keydown", (e) => {
  const counter = e.target.closest(".counter");
  if (!counter || counter.hasAttribute('data-dragging')) return;

  // title編集時操作定義
  if (e.target.matches(".title > input")) {
    switch (e.key) {
      case "Escape":
        e.target.value = e.target.dataset.previousTitle;
        // fall through
      case "Enter":
        e.stopPropagation();
        e.preventDefault();
        counter.focus();
        break;
      default: break;
    }
    return;
  }

  const key = keyCode(e);

  // 非title編集時操作定義
  const keyActions = {
    "T": () => counter.querySelector(".title > input").focus(),
    "R": () => counter.querySelector("button.reset-count").click(),
    "Shift:D": () => {
      const adjacentCounter = counter.nextElementSibling?.closest?.(".counter") ?? counter.previousElementSibling?.closest?.(".counter");
        counter.remove();
        if (adjacentCounter) adjacentCounter.focus();
        else counterBoard.querySelector(".counter")?.focus?.();
    },
    "Shift:A": () => {
      counterBoard.querySelector("#add-counter").click()
      counterBoard.querySelector(".counter:last-of-type").focus();
    },
    "ARROWUP": () => counter.querySelector("button.increment-count").click(),
    "ARROWDOWN": () => counter.querySelector("button.decrement-count").click(),
    "ARROWLEFT": () => counter.previousElementSibling?.closest?.(".counter")?.focus?.(),
    "ARROWRIGHT": () => counter.nextElementSibling?.closest?.(".counter")?.focus?.(),
  };

  if (key in keyActions) {
    keyActions[key]();
    e.stopPropagation();
    e.preventDefault();
  }
});

/**
 * JSDocつけてみる
 * イベントハンドラが設定済みのカウンター要素を生成して返す
 * @param {string} initTitle カウンターのタイトル
 * @param {number} initCount カウンターの値
 * @returns {HTMLDivElement} セットアップ済みのカウンター要素
 */
function createCounterElement(initTitle = "", initCount = 0) {
  const template = document.querySelector("template#counter-template");
  if (!template) {
    // エラーハンドリングもやってみる
    throw new ReferenceError("HTML内に '#counter-template' が見つかりません。");
  }

  /** @type {HTMLDivElement | null} */
  const counter = template.content.cloneNode(true).querySelector("div.counter");
  if (!counter) {
    throw new DOMException("テンプレート内に子要素（div.counter）が存在しません。", "NotFoundError")
  }

  if (initTitle) {
    counter.querySelector(".title input").value = initTitle;
  }
  if (initCount) {
    counter.querySelector("input.display").value = initCount;
  }

  return counter;
}

function handleHeaderButtonClick(button) {
  if (button.matches("#delete-all-counters")) {
    document.querySelectorAll(".counter").forEach((counter) => counter.remove());
    return;
  }

  if (button.matches("#add-preset")) {
    const dialog = updateDialog("preset-name");
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector("input").focus();
    return;
  }
}

function handleMainButtonClick(button) {
  if (button.matches("#add-counter")) {
    const counter = createCounterElement();
    counterBoard.insertBefore(counter, button);
    counter.focus({ focusVisible: true });
    return;
  }

  const counter = button.closest(".counter");

  const isIncrement = button.matches(".increment-count");
  const isDecrement = button.matches(".decrement-count");
  const isReset = button.matches(".reset-count");
  const isRemove = button.matches(".remove-counter");

  if (isRemove) {
    counter.remove();
    return;
  }

  if (isIncrement || isDecrement || isReset) {
    const display = counter.querySelector("input.display");

    if (isIncrement) {
      display.valueAsNumber++;
    } else if (isDecrement) {
      display.valueAsNumber--;
    } else if (isReset) {
      display.valueAsNumber = 0;
    }

    counter.focus({ focusVisible: true });
  }
}

/** @param {KeyboardEvent} event */
function keyCode(event) {
  return (event.shiftKey ? "Shift:" : "")
    + (event.ctrlKey ? "Ctrl:" : "")
    + (event.metaKey ? "Meta:" : "")
    + event.key.toUpperCase();
}

function updateDialog(fieldSetId) {
  const dialog = document.querySelector("dialog");
  if (dialog.open) return;

  const template = document.querySelector("template#modal-dialogs");
  if (!template) return;

  const presetCreateForm = template.content.cloneNode(true).querySelector(`fieldset#${fieldSetId.toString()}`);
  dialog.querySelector("form").replaceChildren(presetCreateForm);
  return dialog;
}
