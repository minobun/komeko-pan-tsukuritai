// data/*.json → Supabase に反映する（mainにマージされたときにGitHub Actionsから実行）。
// ファイルが正（source of truth）。ファイルにない行はDBから消す。
// ただしファイルの欠落・破損による大量削除を防ぐため、1テーブルで
// MAX_DELETES_PER_TABLE 件を超える削除が必要なら何も変更せずに失敗させる。
//
// 必要な環境変数:
//   SUPABASE_URL              … Supabaseプロジェクトのurl
//   SUPABASE_SERVICE_ROLE_KEY … 書き込みにはRLSをバイパスするキーが要る
//   SITE_URL, REVALIDATE_SECRET … 任意。あれば反映後にサイトのキャッシュを再検証する
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { MAX_DELETES_PER_TABLE, TABLES, idsToDelete } from "./data-tables.mjs";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`環境変数 ${name} が設定されていません`);
    process.exit(1);
  }
  return value;
}

const supabase = createClient(
  requireEnv("SUPABASE_URL"),
  requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
  { auth: { persistSession: false } },
);

async function readRows(table) {
  const text = await readFile(`data/${table}.json`, "utf8");
  const rows = JSON.parse(text);
  if (!Array.isArray(rows) || rows.some((r) => typeof r?.id !== "string")) {
    throw new Error(`data/${table}.json は id を持つ行の配列ではありません`);
  }
  return rows;
}

async function dbIds(table) {
  const ids = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase
      .from(table)
      .select("id")
      .order("id")
      .range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    ids.push(...data.map((r) => r.id));
    if (data.length < 1000) return ids;
  }
}

// 1. すべてのファイルを読み、削除件数を先に確認する（ここで失敗すればDBは変えない）
const plan = [];
for (const table of TABLES) {
  const rows = await readRows(table);
  const deletes = idsToDelete(await dbIds(table), rows);
  if (deletes.length > MAX_DELETES_PER_TABLE) {
    throw new Error(
      `${table}: ${deletes.length}件の削除が必要です（上限${MAX_DELETES_PER_TABLE}件）。ファイルを確認してください`,
    );
  }
  plan.push({ table, rows, deletes });
}

// 2. 親から順にupsert
for (const { table, rows } of plan) {
  for (let i = 0; i < rows.length; i += 500) {
    const { error } = await supabase
      .from(table)
      .upsert(rows.slice(i, i + 500), { onConflict: "id" });
    if (error) throw new Error(`${table} のupsertに失敗: ${error.message}`);
  }
  console.log(`${table}: ${rows.length}件を反映`);
}

// 3. 子から順に削除
for (const { table, deletes } of [...plan].reverse()) {
  if (deletes.length === 0) continue;
  const { error } = await supabase.from(table).delete().in("id", deletes);
  if (error) throw new Error(`${table} の削除に失敗: ${error.message}`);
  console.log(`${table}: ${deletes.length}件を削除`);
}

// 4. サイトのキャッシュを再検証（任意）
const siteUrl = process.env.SITE_URL;
const secret = process.env.REVALIDATE_SECRET;
if (siteUrl && secret) {
  const res = await fetch(`${siteUrl.replace(/\/+$/, "")}/api/revalidate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
  });
  console.log(res.ok ? "サイトのキャッシュを再検証しました" : `再検証に失敗: HTTP ${res.status}`);
}
