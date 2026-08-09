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

counterBoard.addEventListener("focus", (e) => {
  if (!e.target.matches(".counter > .title > input")) return;
  e.target.dataset.previousTitle = e.target.value;
}, { capture: true });

counterBoard.addEventListener("blur", (e) => {
  if (!e.target.matches(".counter > .title > input")) return;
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
        e.preventDefault();
        counter.focus();
        break;
      default: break;
    }
    return;
  }

  // 非title編集時操作定義
  const keyActions = {
    "t": () => counter.querySelector(".title > input").focus(),
    "r": () => counter.querySelector("button.reset-count").click(),
    "ArrowUp": () => counter.querySelector("button.increment-count").click(),
    "ArrowDown": () => counter.querySelector("button.decrement-count").click(),
  };

  if (e.key in keyActions) {
    keyActions[e.key]();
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
    counterBoard.insertBefore(createCounterElement(), button);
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

function updateDialog(fieldSetId) {
  const dialog = document.querySelector("dialog");
  if (dialog.open) return;

  const template = document.querySelector("template#modal-dialogs");
  if (!template) return;

  const presetCreateForm = template.content.cloneNode(true).querySelector(`fieldset#${fieldSetId.toString()}`);
  dialog.querySelector("form").replaceChildren(presetCreateForm);
  return dialog;
}
