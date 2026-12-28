"use client";

// レシピ詳細の「作ってみた？」。任意のワンタップ回答で、調理の成否を
// 外部リンクのクリックとは別に数える（README「利用価値の計測」）。
// 答えたことは同じブラウザで二度聞かないよう localStorage に「レシピIDと答え」だけ残す（送らない）。

import { useState, useSyncExternalStore } from "react";
import type { MadeItResult } from "@/lib/usage-events";
import { trackUsage } from "@/lib/usage-tracker";

const STORAGE_PREFIX = "komeko-made-it:";

const LABELS: Record<MadeItResult, string> = {
  success: "うまくできた",
  failure: "うまくいかなかった",
};

function readAnswer(recipeId: string): MadeItResult | null {
  try {
    const value = window.localStorage.getItem(STORAGE_PREFIX + recipeId);
    return value === "success" || value === "failure" ? value : null;
  } catch {
    return null;
  }
}

function saveAnswer(recipeId: string, answer: MadeItResult | null): void {
  try {
    if (answer) {
      window.localStorage.setItem(STORAGE_PREFIX + recipeId, answer);
    } else {
      window.localStorage.removeItem(STORAGE_PREFIX + recipeId);
    }
  } catch {
    // 保存できなくても回答自体は送れているので気にしない
  }
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

const buttonClass =
  "rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-amber-800 hover:text-amber-800";

export function MadeItPrompt({ recipeId }: { recipeId: string }) {
  // 保存済みの答え（サーバー描画時は未回答として描き、表示後に読み直す）
  const stored = useSyncExternalStore(
    subscribe,
    () => readAnswer(recipeId),
    () => null,
  );
  // この画面で押した答え。undefined はまだ押していない、null は「答えを変える」
  const [picked, setPicked] = useState<MadeItResult | null | undefined>(undefined);
  const answer = picked === undefined ? stored : picked;

  const choose = (result: MadeItResult) => {
    setPicked(result);
    saveAnswer(recipeId, result);
    trackUsage({ type: "made_it", recipeId, result });
  };

  return (
    <section
      aria-labelledby="made-it-heading"
      className="mt-10 rounded-lg border border-stone-200 bg-white p-4"
    >
      <h2 id="made-it-heading" className="text-sm font-semibold text-stone-800">
        このレシピ、作ってみましたか？
      </h2>
      {answer ? (
        <p role="status" className="mt-2 text-sm text-stone-600">
          回答ありがとうございます（{LABELS[answer]}）。
          <button
            type="button"
            className="ml-2 text-xs text-stone-500 underline hover:text-amber-800"
            onClick={() => {
              setPicked(null);
              saveAnswer(recipeId, null);
            }}
          >
            答えを変える
          </button>
        </p>
      ) : (
        <>
          <p className="mt-1 text-xs text-stone-500">
            作った方だけ、どちらかを押してください。匿名で数えるだけで、名前などは送りません。
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(LABELS) as MadeItResult[]).map((result) => (
              <button
                key={result}
                type="button"
                className={buttonClass}
                onClick={() => choose(result)}
              >
                {LABELS[result]}
              </button>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
