import { ArrowDownUp, ArrowRight, Bot, ChevronRight, CircleAlert, ShieldBan, ShieldCheck, Wallet } from 'lucide-react'
import { money, type Workspace } from './security'
import { AgentMark, Badge, PanelHeading, TradeTable, Usage, findAgent } from './ui'

interface Props {
  state: Workspace
  openAgent: (id?: string) => void
  openTrade: (id?: string) => void
  openIncident: (id?: string) => void
}

export function Overview({ state, openAgent, openTrade, openIncident }: Props) {
  const active = state.agents.filter((agent) => agent.status === 'Active').length
  const blocked = state.trades.filter((trade) => trade.status === 'Blocked')
  const stats = [
    { label: 'Active Agents', value: String(active).padStart(2, '0'), note: `of ${state.agents.length} managed agents`, icon: Bot, tone: 'blue' },
    { label: 'Today’s Spending', value: money(state.agents.reduce((total, agent) => total + agent.used, 0)), unit: 'USDC', note: 'Settled during the demo day', icon: Wallet, tone: 'blue' },
    { label: 'Blocked Transactions', value: String(blocked.length).padStart(2, '0'), note: 'Rejected at execution', icon: ShieldBan, tone: 'danger' },
    { label: 'Prevented Unauthorized Spending', value: money(blocked.reduce((total, trade) => total + trade.amount, 0)), unit: 'USDC', note: 'Across blocked transactions', icon: ShieldCheck, tone: 'success' },
  ]

  return <>
    <div className="metrics">
      {stats.map(({ label, value, note, icon: Icon, tone, unit }) => <section className="panel metric" key={label}>
        <span className={`metric-icon ${tone}`}><Icon size={19} /></span>
        <p className="metric-label">{label}</p>
        <div className="metric-value">{value} {unit && <span>{unit}</span>}</div>
        <p className="metric-note">{note}</p>
      </section>)}
    </div>
    <div className="overview-grid">
      <section className="panel">
        <PanelHeading title="Agent Permissions" subtitle="Grant status and daily spending by agent.">
          <button className="text-button" onClick={() => openAgent()}>Manage agents <ArrowRight size={15} /></button>
        </PanelHeading>
        <div className="agent-summary">
          <div className="agent-summary-labels"><span>Agent</span><span>Permission</span><span>Daily usage</span><span /></div>
          {state.agents.map((agent) => <div className="agent-summary-row" key={agent.id}>
            <div className="agent-identity"><AgentMark agent={agent} /><div><strong>{agent.name}</strong><span className="mono">Grant v{agent.version}</span></div></div>
            <div><Badge>{agent.status}</Badge></div><Usage agent={agent} />
            <button className="icon-button" aria-label={`Manage ${agent.name}`} onClick={() => openAgent(agent.id)}><ChevronRight size={16} /></button>
          </div>)}
        </div>
      </section>
      <section className="panel">
        <PanelHeading title="Recent Security Events" subtitle="Incidents that need a closer look." />
        <div className="security-events">
          {state.incidents.slice(0, 2).map((incident) => {
            const trade = blocked.find((item) => item.id === incident.tradeId)
            if (!trade) return null
            const agent = findAgent(state, trade.agentId)
            return <button className="security-event" key={incident.id} onClick={() => openIncident(incident.id)}>
              <span className="metric-icon danger"><CircleAlert size={17} /></span>
              <span><strong>{incident.type}</strong><small>{agent?.name} · {money(trade.amount)} USDC</small></span>
              <ChevronRight size={16} />
            </button>
          })}
          <button className="text-button events-link" onClick={() => openIncident()}>Open Incident Forensics <ArrowRight size={15} /></button>
        </div>
      </section>
    </div>
    <section className="panel">
      <PanelHeading title="Recent Transactions" subtitle="Latest RWA requests and execution results.">
        <button className="text-button" onClick={() => openTrade()}><ArrowDownUp size={15} /> All transactions <ArrowRight size={15} /></button>
      </PanelHeading>
      <TradeTable trades={state.trades.slice(0, 5)} agents={state.agents} onSelect={openTrade} />
    </section>
  </>
}
