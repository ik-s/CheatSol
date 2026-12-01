import { useState, type FormEvent } from 'react'
import { ArrowRight, FlaskConical, Play, ScanLine, ShieldCheck } from 'lucide-react'
import { money, type Workspace } from './security'
import { Badge, CheckIcon, Field, Fields, Modal, PanelHeading, TradeTable } from './ui'

export function Transactions({ state, selected, onSelect, onPreview, onExecute, onIncident }: {
  state: Workspace; selected: string; onSelect: (id: string) => void
  onPreview: (agent: string, asset: string, amount: number, market: string) => void
  onExecute: (id: string) => void; onIncident: (id: string) => void
}) {
  const [create, setCreate] = useState(false)
  const trade = state.trades.find((item) => item.id === selected) ?? state.trades[0]
  const incident = state.incidents.find((item) => item.tradeId === trade.id)
  return <>
    <section className="panel">
      <PanelHeading title="Transaction Log"><button className="button" onClick={() => setCreate(true)}><FlaskConical size={16} /> New simulation</button></PanelHeading>
      <TradeTable trades={state.trades} agents={state.agents} onSelect={onSelect} selected={trade.id} />
    </section>
    <section className="panel">
      <PanelHeading title={`Transaction ${trade.id}`} subtitle={`${trade.asset} purchase · ${trade.market}`}><Badge>{trade.status}</Badge></PanelHeading>
      <div className="trade-stages">
        <div className="stage">
          <div className="stage-header"><span className="metric-icon blue"><ScanLine size={19} /></span><div><span className="stage-time">Before execution · {trade.evidence[2].time} UTC</span><h3>Transaction Preview</h3></div><Badge>Passed</Badge></div>
          <p>Simulated asset changes for the market-approved request.</p>
          <Fields>
            <Field label="Estimated Payment"><span className="money-out">−{money(trade.amount)} USDC</span></Field>
            <Field label="Estimated Receipt"><span className="money-in">+{money(trade.units)} {trade.asset}</span></Field>
            <Field label="Market Approval"><span className="mono">{trade.evidence[1].approval}</span></Field>
            <Field label="Grant at Preview">v{trade.previewVersion} · {trade.evidence[2].permission}</Field>
          </Fields>
        </div>
        <div className="stage">
          <div className="stage-header"><span className="metric-icon blue"><ShieldCheck size={19} /></span><div><span className="stage-time">At execution{trade.status !== 'Previewed' && ` · ${trade.evidence.at(-1)?.time} UTC`}</span><h3>Grant Guard</h3></div><Badge>{trade.status === 'Settled' ? 'Passed' : trade.status === 'Blocked' ? 'Failed' : 'Pending'}</Badge></div>
          <p>Checks the current grant against the signed request.</p>
          <ul className="checklist">{trade.checks.map((check) => <li key={check.label}><CheckIcon result={check.result} /><div><strong>{check.label}</strong><small>{check.detail}</small></div><Badge>{check.result}</Badge></li>)}</ul>
          {trade.status === 'Previewed' && <button className="button primary" onClick={() => onExecute(trade.id)}><Play size={15} /> Simulate execution</button>}
          {incident && <button className="text-button" onClick={() => onIncident(incident.id)}>Investigate blocked execution <ArrowRight size={15} /></button>}
        </div>
      </div>
    </section>
    {create && <Modal title="Simulate a transaction" onClose={() => setCreate(false)}>
      <TradeForm state={state} onClose={() => setCreate(false)} onPreview={(agent, asset, amount, market) => {
        onPreview(agent, asset, amount, market)
        setCreate(false)
      }} />
    </Modal>}
  </>
}

function TradeForm({ state, onClose, onPreview }: {
  state: Workspace; onClose: () => void; onPreview: (agent: string, asset: string, amount: number, market: string) => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    onPreview(String(data.get('agent')), String(data.get('asset')), Number(data.get('amount')), String(data.get('market')))
  }
  return <form onSubmit={submit}>
    <div className="modal-body form-grid">
      <label>Agent<select name="agent">{state.agents.map((agent) => <option key={agent.id} value={agent.id}>{agent.name} ({agent.status})</option>)}</select></label>
      <label>Asset<select name="asset"><option>AAPLx</option><option>TSLAx</option><option>NVDAx</option></select></label>
      <label>Amount (USDC)<input name="amount" type="number" min="1" max="1000000000" defaultValue="10000" required /></label>
      <label>Market<select name="market"><option>Ondo Global Markets</option><option>Demo Secondary Market</option></select></label>
    </div>
    <div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Run preview</button></div>
  </form>
}
