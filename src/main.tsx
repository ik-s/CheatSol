import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownUp, ArrowRight, Bot, ChevronRight, FlaskConical, LayoutDashboard, Play, RotateCcw, ScanSearch, ShieldCheck } from 'lucide-react'
import { AgentManagement } from './AgentManagement'
import { Forensics } from './Forensics'
import { Overview } from './Overview'
import { Transactions } from './Transactions'
import { executeTrade, initialWorkspace, requestTrade, revokeGrant, runScenario, scenarios, updateLimits, type Scenario } from './security'
import { Badge, Modal, WorkspaceTime } from './ui'
import './styles.css'

const pages = {
  overview: { title: 'Overview', subtitle: 'Monitor agent permissions, RWA activity, and execution risks.', icon: LayoutDashboard },
  agents: { title: 'Agent Management', subtitle: 'Review trading grants, adjust spending limits, and revoke permissions.', icon: Bot },
  transactions: { title: 'Transactions', subtitle: 'Compare pre-execution previews with execution-time grant checks.', icon: ArrowDownUp },
  forensics: { title: 'Incident Forensics', subtitle: 'Reconstruct blocked transactions and verify their simulated impact.', icon: ScanSearch },
}
type Page = keyof typeof pages
const pageKeys = Object.keys(pages) as Page[]

function currentPage(): Page {
  return pageKeys.find((page) => window.location.hash === '#' + page) ?? 'overview'
}

function App() {
  const [page, setPage] = useState(currentPage)
  const [state, setState] = useState(initialWorkspace)
  const [agentId, setAgentId] = useState('')
  const [tradeId, setTradeId] = useState('')
  const [incidentId, setIncidentId] = useState('')
  const [demoOpen, setDemoOpen] = useState(false)
  const [scenario, setScenario] = useState<Scenario>('B')

  useEffect(() => {
    const sync = () => setPage(currentPage())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    document.title = pages[page].title + ' | Agent Security'
    window.scrollTo(0, 0)
  }, [page])

  function openAgent(id?: string) {
    if (id) setAgentId(id)
    window.location.hash = 'agents'
  }
  function openTrade(id?: string) {
    if (id) setTradeId(id)
    window.location.hash = 'transactions'
  }
  function openIncident(id?: string) {
    if (id) setIncidentId(id)
    window.location.hash = 'forensics'
  }
  function startDemo() {
    const next = runScenario(scenario)
    setState(next)
    setAgentId(next.trades[0].agentId)
    setTradeId(next.trades[0].id)
    setIncidentId(next.incidents[0].id)
    setDemoOpen(false)
  }
  function reset() {
    setState(initialWorkspace())
    setAgentId('')
    setTradeId('')
    setIncidentId('')
    setScenario('B')
  }
  const result = state.scenario && state.trades.find((trade) => trade.id === 'TX-1050')
  const resultIncident = result && state.incidents.find((incident) => incident.tradeId === result.id)

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview"><span className="brand-mark"><ShieldCheck size={23} /></span><span><strong>Agent Security</strong><small>Control Center</small></span></a>
      <nav aria-label="Workspace">
        <div className="nav-label">Workspace</div>
        {pageKeys.map((key) => {
          const Icon = pages[key].icon
          return <a className={`nav-link ${key === page ? 'active' : ''}`} href={`#${key}`} key={key} aria-current={key === page ? 'page' : undefined}><Icon size={18} />{pages[key].title}</a>
        })}
      </nav>
      <div className="sidebar-footer"><span className="sidebar-indicator"><FlaskConical size={16} /></span><div><strong>Simulation workspace</strong><small>Solana RWA · Mock data</small></div></div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumb"><span>Workspace</span><ChevronRight size={15} /><strong>{pages[page].title}</strong></div>
        <span className="simulation-label"><FlaskConical size={15} /> Simulation Mode</span>
      </header>
      <main className="content">
        <div className="page-heading">
          <div><h1>{pages[page].title}</h1><p>{pages[page].subtitle}</p></div>
          <div className="page-actions"><button className="button" onClick={reset}><RotateCcw size={15} /> Reset</button><button className="button primary" onClick={() => setDemoOpen(true)}><Play size={15} /> Run demo</button></div>
        </div>
        <div className="context-bar"><WorkspaceTime /><span>All transactions and security checks use simulated data.</span></div>
        {result && <section className="demo-result" aria-live="polite">
          <span className="metric-icon blue"><FlaskConical size={17} /></span>
          <div><strong>Scenario {state.scenario} · {scenarios.find((item) => item.id === state.scenario)?.name}</strong><small>Preview passed · Execution {result.status.toLowerCase()}</small></div>
          <Badge>{result.status}</Badge>
          <button className="text-button" onClick={() => resultIncident ? openIncident(resultIncident.id) : openTrade(result.id)}>{resultIncident ? 'Investigate' : 'View transaction'} <ArrowRight size={15} /></button>
        </section>}
        {page === 'overview' && <Overview state={state} openAgent={openAgent} openTrade={openTrade} openIncident={openIncident} />}
        {page === 'agents' && <AgentManagement state={state} selected={agentId} onSelect={setAgentId}
          onLimits={(id, per, daily) => setState((current) => updateLimits(current, id, per, daily))}
          onRevoke={(id) => setState((current) => revokeGrant(current, id))} />}
        {page === 'transactions' && <Transactions state={state} selected={tradeId} onSelect={setTradeId} onIncident={openIncident}
          onPreview={(agent, asset, amount, market) => {
            setTradeId('TX-' + state.nextId)
            setState((current) => requestTrade(current, agent, asset, amount, market))
          }}
          onExecute={(id) => setState((current) => executeTrade(current, id))} />}
        {page === 'forensics' && <Forensics state={state} selected={incidentId} onSelect={setIncidentId} onTrade={openTrade} />}
      </main>
    </div>
    {demoOpen && <Modal title="Run a demo scenario" onClose={() => setDemoOpen(false)}>
      <div className="modal-body demo-options">
        <p>Each scenario starts from the original sample data.</p>
        {scenarios.map((item) => <label className={`demo-option ${scenario === item.id ? 'current' : ''}`} key={item.id}>
          <input type="radio" name="scenario" value={item.id} checked={scenario === item.id} onChange={() => setScenario(item.id)} />
          <span><strong>{item.id}. {item.name}</strong><small>{item.detail}</small></span>
        </label>)}
      </div>
      <div className="modal-actions"><button className="button" onClick={() => setDemoOpen(false)}>Cancel</button><button className="button primary" onClick={startDemo}><Play size={15} /> Run scenario</button></div>
    </Modal>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
