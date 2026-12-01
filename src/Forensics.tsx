import { useState } from 'react'
import { ArrowUpRight, Check, ChevronRight, CircleAlert, FileText, ShieldAlert, X } from 'lucide-react'
import { money, type Incident, type Trade, type Workspace } from './security'
import { Badge, Field, Fields, PanelHeading, findAgent } from './ui'

export function Forensics({ state, selected, onSelect, onTrade }: {
  state: Workspace; selected: string; onSelect: (id: string) => void; onTrade: (id: string) => void
}) {
  const incident = state.incidents.find((item) => item.id === selected) ?? state.incidents[0]
  const trade = state.trades.find((item) => item.id === incident.tradeId)
  return <div className="detail-grid investigation">
    <section className="panel selection-panel">
      <PanelHeading title="Incident Queue" />
      {state.incidents.map((item) => {
        const attempted = state.trades.find((entry) => entry.id === item.tradeId)
        const agent = attempted && findAgent(state, attempted.agentId)
        return <button className={`selection-item incident-item ${item.id === incident.id ? 'current' : ''}`} key={item.id} aria-pressed={item.id === incident.id} onClick={() => onSelect(item.id)}>
          <span className="metric-icon danger"><ShieldAlert size={16} /></span>
          <span><small className="mono">{item.id}</small><strong>{item.type}</strong><small>{agent?.name}</small></span><ChevronRight size={15} />
        </button>
      })}
    </section>
    {trade && <Investigation key={incident.id} incident={incident} trade={trade} state={state} onTrade={onTrade} />}
  </div>
}

function Investigation({ incident, trade, state, onTrade }: { incident: Incident; trade: Trade; state: Workspace; onTrade: (id: string) => void }) {
  const [eventIndex, setEventIndex] = useState(trade.evidence.length - 1)
  const evidence = trade.evidence[eventIndex]
  const agent = findAgent(state, trade.agentId)
  return <div className="stack">
    <section className="panel incident-overview">
      <PanelHeading title={incident.type} subtitle={incident.id}><Badge>Contained</Badge></PanelHeading>
      <div className="panel-body">
        <div className="incident-impact">
          <div><span>Attempted Transaction Amount</span><strong>{money(trade.amount)} <small>USDC</small></strong></div>
          <div><span>Actual Settled Amount</span><strong>0 <small>USDC</small></strong></div>
          <div><span>Prevented Unauthorized Spending</span><strong className="money-in">{money(trade.amount)} <small>USDC</small></strong></div>
        </div>
        <div className="incident-meta"><span>Affected Agent <strong>{agent?.name}</strong></span><button className="text-button" onClick={() => onTrade(trade.id)}>{trade.id} <ArrowUpRight size={15} /></button></div>
      </div>
    </section>
    <section className="panel">
      <PanelHeading title="Investigation Workspace" subtitle="Select a timeline event to inspect the recorded evidence." />
      <div className="investigation-grid">
        <div className="timeline"><h3>Event Timeline <span>UTC</span></h3>
          <ol>{trade.evidence.map((item, index) => {
            const Icon = item.tone === 'success' ? Check : item.tone === 'warning' ? CircleAlert : item.tone === 'danger' ? X : FileText
            return <li key={item.title}>
              <button className={`timeline-event ${index === eventIndex ? 'current' : ''}`} aria-pressed={index === eventIndex} onClick={() => setEventIndex(index)}>
                <span className={`timeline-icon ${item.tone ?? 'blue'}`}><Icon size={15} /></span>
                <span><small className="mono">{item.time}</small><strong>{item.title}</strong></span><ChevronRight size={15} />
              </button>
            </li>
          })}</ol>
        </div>
        <div className="evidence">
          <span className="evidence-label"><FileText size={15} /> Event Evidence</span>
          <h3>{evidence.title}</h3><p>{evidence.detail}</p>
          <Fields>
            <Field label="Permission at Event"><Badge>{evidence.permission}</Badge></Field>
            <Field label="Grant Version">v{evidence.version}</Field>
            <Field label="Transaction Amount">{money(trade.amount)} USDC</Field>
            <Field label="Market Approval"><span className="mono">{evidence.approval ?? 'Awaiting approval'}</span></Field>
          </Fields>
          <div className={`execution-result ${evidence.tone ?? 'blue'}`}><span>Simulated On-Chain Result</span><strong>{evidence.outcome}</strong></div>
        </div>
      </div>
    </section>
  </div>
}
