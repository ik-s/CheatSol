import { useEffect, useRef, type ReactNode } from 'react'
import { Bot, Check, ChevronRight, Clock3, Minus, X } from 'lucide-react'
import { money, type Agent, type Trade, type Workspace } from './security'

type Tone = 'success' | 'warning' | 'danger' | 'neutral'
const statusTone: Record<string, Tone> = {
  Active: 'success', Settled: 'success', Passed: 'success', Contained: 'success',
  Revoked: 'danger', Blocked: 'danger', Failed: 'danger', Previewed: 'warning', Pending: 'neutral',
}

export function Badge({ children, tone }: { children: string; tone?: Tone }) {
  return <span className={`badge ${tone ?? statusTone[children] ?? 'neutral'}`}><i />{children}</span>
}

export function AgentMark({ agent }: { agent: Agent }) {
  return <span className={`agent-mark ${agent.id}`}><Bot size={17} /></span>
}

export function Usage({ agent }: { agent: Agent }) {
  const percent = Math.round(agent.used / agent.daily * 100)
  return <div className="usage">
    <div className="usage-label"><span><strong>{money(agent.used)}</strong> / {money(agent.daily)} USDC</span><span>{percent}%</span></div>
    <div className="progress" role="progressbar" aria-label={`${agent.name} daily usage`} aria-valuenow={Math.min(percent, 100)} aria-valuetext={`${percent}% used`}>
      <div className={agent.status === 'Revoked' ? 'disabled' : percent >= 80 ? 'warning' : ''} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  </div>
}

export function PanelHeading({ title, children, subtitle }: { title: string; subtitle?: string; children?: ReactNode }) {
  return <div className="panel-heading"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</div>
}

export function Fields({ children }: { children: ReactNode }) {
  return <dl className="fields">{children}</dl>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>
}

export function CheckIcon({ result }: { result: string }) {
  const Icon = result === 'Passed' ? Check : result === 'Failed' ? X : Minus
  return <span className={`check-icon ${statusTone[result]}`}><Icon size={14} /></span>
}

export function TradeTable({ trades, agents, onSelect, selected }: { trades: Trade[]; agents: Agent[]; onSelect: (id: string) => void; selected?: string }) {
  return <div className="table-scroll"><table>
    <thead><tr><th>Transaction ID</th><th>Agent</th><th>Asset</th><th>Amount</th><th>Market</th><th>Timestamp <span className="muted">(UTC)</span></th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
    <tbody>{trades.map((trade) => <tr key={trade.id} className={selected === trade.id ? 'selected-row' : ''}>
      <td><button className="table-link mono" onClick={() => onSelect(trade.id)}>{trade.id}</button></td>
      <td>{agents.find((agent) => agent.id === trade.agentId)?.name}</td>
      <td><span className="asset-tag">{trade.asset}</span></td>
      <td className="amount">{money(trade.amount)} <span className="muted">USDC</span></td>
      <td className="muted">{trade.market}</td><td className="mono muted">{trade.time}</td>
      <td><Badge>{trade.status}</Badge></td>
      <td><button className="icon-button" aria-label={`Open ${trade.id}`} onClick={() => onSelect(trade.id)}><ChevronRight size={16} /></button></td>
    </tr>)}</tbody>
  </table></div>
}

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  return <dialog ref={dialog} aria-labelledby="modal-title" onCancel={(event) => { event.preventDefault(); onClose() }}>
    <div className="modal-header"><h2 id="modal-title">{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button></div>
    {children}
  </dialog>
}

export function WorkspaceTime() {
  return <span className="workspace-time"><Clock3 size={14} /> Dec 01, 2026 · UTC</span>
}

export const findAgent = (state: Workspace, id: string) => state.agents.find((agent) => agent.id === id)
