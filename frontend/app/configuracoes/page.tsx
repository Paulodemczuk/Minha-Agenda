"use client"

import { useState } from "react"
import { Download, Settings } from "lucide-react"
import { ThemeSelect } from "@/components/theme-select"
import { getApiBase } from "@/lib/api-config"
import { clearCache } from "@/lib/api-cache"
import { getTodayLocalDateString } from "@/lib/tasks"

type Plan = { novos: Record<string, number>; existentes: Record<string, number>; conflitos: string[]; token: string }
const names: Record<string, string> = { semestres: "Semestres", disciplinas: "Disciplinas", tarefas: "Tarefas", avaliacoes: "Avaliações", feriados: "Feriados", cancelamentos: "Cancelamentos", faltas: "Faltas por aula" }
const control = "shell-touch min-h-11 rounded-xl border border-border px-4 py-2 text-sm font-medium disabled:opacity-50"

async function readResponse(response: Response) {
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(typeof data?.detail === "string" ? data.detail : "Não foi possível acessar seus dados. Tente novamente.")
  return data
}

export default function SettingsPage() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [backup, setBackup] = useState<unknown>(null)
  const [plan, setPlan] = useState<Plan | null>(null)

  async function exportBackup() {
    setBusy(true); setError(null); setMessage(null)
    try {
      const data = await readResponse(await fetch(`${getApiBase()}/backup/`))
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
      const anchor = document.createElement("a")
      anchor.href = url; anchor.download = `minha-agenda-${getTodayLocalDateString()}.json`
      document.body.appendChild(anchor); anchor.click(); anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setMessage("Arquivo preparado para download. Guarde uma cópia em um local seguro, na nuvem ou no seu dispositivo.")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível exportar.") }
    finally { setBusy(false) }
  }

  async function inspect(file?: File) {
    setPlan(null); setBackup(null); setError(null); setMessage(null)
    if (!file) return
    setBusy(true)
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error("Escolha um arquivo de até 5 MB.")
      let data: unknown
      try { data = JSON.parse(await file.text()) }
      catch { throw new Error("Este arquivo não é um backup JSON válido.") }
      const result: Plan = await readResponse(await fetch(`${getApiBase()}/backup/conferir`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      }))
      setBackup(data); setPlan(result)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível conferir o arquivo.") }
    finally { setBusy(false) }
  }

  async function importBackup() {
    if (!plan || !backup || plan.conflitos.length || busy) return
    setBusy(true); setError(null)
    try {
      const result = await readResponse(await fetch(`${getApiBase()}/backup/importar`, {
        method: "POST", headers: { "Content-Type": "application/json", "If-Match": plan.token }, body: JSON.stringify(backup),
      }))
      clearCache()
      const total = Object.values(result.importados as Record<string, number>).reduce((a, b) => a + b, 0)
      setMessage(`${total} ${total === 1 ? "registro recuperado" : "registros recuperados"}. Os dados existentes foram preservados.`)
      setBackup(null); setPlan(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível importar.")
      setPlan(null); setBackup(null)
    } finally { setBusy(false) }
  }

  return <main className="mx-auto w-full max-w-3xl space-y-6 px-4 py-6 sm:px-6">
    <header className="flex items-center gap-3 border-b border-border pb-5">
      <Settings className="size-6 shrink-0" aria-hidden="true" />
      <div><h1 className="page-title">Configurações</h1><p className="mt-1 text-sm text-muted-foreground">Preferências e cuidados com seus dados.</p></div>
    </header>
    <section aria-labelledby="appearance-title" className="space-y-4 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div><h2 id="appearance-title" className="text-lg font-semibold">Aparência</h2><p className="mt-1 text-sm text-muted-foreground">Escolha como o app aparece neste dispositivo.</p></div>
      <ThemeSelect />
    </section>
    <section aria-labelledby="backup-title" className="space-y-5 rounded-3xl border border-border bg-card p-5 sm:p-6">
      <div><h2 id="backup-title" className="text-lg font-semibold">Seus dados</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">O backup inclui semestres, disciplinas, tarefas, notas, faltas por aula, cancelamentos e feriados. Guarde cópias regularmente e antes de mudanças importantes.</p></div>
      <button type="button" onClick={() => void exportBackup()} disabled={busy} className={`${control} inline-flex items-center gap-2 bg-primary text-primary-foreground`}><Download className="size-4" aria-hidden="true" />Exportar backup JSON</button>
      <div className="space-y-3 border-t border-border pt-5">
        <h3 className="font-medium">Recuperar um backup</h3>
        <p className="text-sm leading-relaxed text-muted-foreground">Recupera apenas registros ausentes. Nada é apagado ou sobrescrito. Se houver diferenças em registros existentes, a importação será bloqueada para você conferir os dados.</p>
        <label className="block text-sm font-medium" htmlFor="backup-file">Selecionar backup JSON</label>
        <input id="backup-file" type="file" accept=".json,application/json" disabled={busy}
          className="block w-full min-w-0 rounded-xl border border-input p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-foreground"
          onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; void inspect(file) }} />
      </div>
      {busy && <p role="status" className="text-sm text-muted-foreground">Processando seus dados…</p>}
      {plan && <div className="space-y-4 rounded-2xl border border-border p-4">
        <h3 className="font-medium">Confira antes de importar</h3>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="pb-2 pr-3">Dados</th><th className="pb-2 pr-3">Recuperar</th><th className="pb-2">Já existentes</th></tr></thead>
          <tbody>{Object.keys(plan.novos).map(key => <tr key={key}><th className="py-1 pr-3 font-normal">{names[key] ?? key}</th><td>{plan.novos[key]}</td><td>{plan.existentes[key] ?? 0}</td></tr>)}</tbody></table></div>
        {plan.conflitos.length > 0 && <div role="alert" className="space-y-2 text-sm text-destructive"><p>Importação bloqueada. Nenhum dado foi alterado.</p><ul className="list-disc space-y-1 pl-5">{plan.conflitos.map((conflict, index) => <li key={index} className="break-words">{conflict}</li>)}</ul></div>}
        <button type="button" disabled={busy || plan.conflitos.length > 0 || Object.values(plan.novos).every(count => count === 0)} className={`${control} bg-primary text-primary-foreground`} onClick={() => void importBackup()}>Confirmar importação</button>
      </div>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="text-sm text-foreground">{message}</p>}
    </section>
  </main>
}
