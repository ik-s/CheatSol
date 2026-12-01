import { useState, type FormEvent } from 'react'
import { ChevronRight, Pencil, ShieldBan } from 'lucide-react'
import { money, type Agent, type Workspace } from './security'
import { AgentMark, Badge, Field, Fields, Modal, PanelHeading, Usage } from './ui'

export function AgentManagement({ state, selected, onSelect, onLimits, onRevoke }: {
  state: Workspace; selected: string; onSelect: (id: string) => void
  onLimits: (id: string, per: number, daily: number) => void; onRevoke: (id: string) => void
}) {
  const agent = state.agents.find((item) => item.id === selected) ?? state.agents[0]
  const [dialog, setDialog] = useState<'limits' | 'revoke' | null>(null)
  const close = () => setDialog(null)
  return <div className="detail-grid">
    <section className="panel selection-panel">
      <PanelHeading title="Managed Agents" />
      {state.agents.map((item) => <button className={`selection-item ${item.id === agent.id ? 'current' : ''}`} key={item.id} onClick={() => onSelect(item.id)} aria-pressed={item.id === agent.id}>
        <AgentMark agent={item} /><span><strong>{item.name}</strong><small>{item.status} · Grant v{item.version}</small></span><ChevronRight size={16} />
      </button>)}
    </section>
    <div className="stack">
      <section className="panel">
        <PanelHeading title={agent.name} subtitle="Trading permission"><Badge>{agent.status}</Badge></PanelHeading>
        <div className="panel-body"><Fields>
          <Field label="Agent Name">{agent.name}</Field>
          <Field label="Permission Status"><Badge>{agent.status}</Badge></Field>
          <Field label="Agent Wallet"><span className="mono wallet-address">{agent.wallet}</span></Field>
          <Field label="Allowed Market">{agent.market}</Field>
          <Field label="Allowed Assets"><span className="flex flex-wrap gap-2">{agent.assets.map((asset) => <span key={asset} className="asset-tag">{asset}</span>)}</span></Field>
          <Field label="Expiration Date">{agent.expires}</Field>
          <Field label="Grant Version">v{agent.version}</Field>
        </Fields></div>
      </section>
      <section className="panel">
        <PanelHeading title="Spending Limits"><button className="button" onClick={() => setDialog('limits')} disabled={agent.status === 'Revoked'}><Pencil size={15} /> Edit limits</button></PanelHeading>
        <div className="panel-body stack">
          <Fields>
            <Field label="Per-Transaction Limit">{money(agent.perTransaction)} USDC</Field>
            <Field label="Daily Spending Limit">{money(agent.daily)} USDC</Field>
            <Field label="Used Today">{money(agent.used)} USDC</Field>
            <Field label="Remaining Today">{money(Math.max(0, agent.daily - agent.used))} USDC</Field>
          </Fields>
          <Usage agent={agent} />
        </div>
      </section>
      <section className="panel revoke-panel">
        <div><h2>Emergency Revoke</h2><p>Immediately withdraw this agent’s trading permission, including for previously signed requests.</p></div>
        <button className="button danger-button" onClick={() => setDialog('revoke')} disabled={agent.status === 'Revoked'}><ShieldBan size={16} /> {agent.status === 'Revoked' ? 'Grant revoked' : 'Emergency revoke'}</button>
      </section>
    </div>
    {dialog === 'limits' && <LimitDialog agent={agent} onClose={close} onSave={(per, daily) => { onLimits(agent.id, per, daily); close() }} />}
    {dialog === 'revoke' && <Modal title="Revoke trading permission?" onClose={close}>
      <div className="modal-body"><p>{agent.name} will be unable to settle trades under this grant. Pending requests will be checked at execution.</p></div>
      <div className="modal-actions"><button className="button" onClick={close}>Cancel</button><button className="button danger-solid" onClick={() => { onRevoke(agent.id); close() }}>Revoke grant</button></div>
    </Modal>}
  </div>
}

function LimitDialog({ agent, onClose, onSave }: { agent: Agent; onClose: () => void; onSave: (per: number, daily: number) => void }) {
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const per = Number(data.get('per'))
    const daily = Number(data.get('daily'))
    if (!Number.isSafeInteger(per) || !Number.isSafeInteger(daily) || per < 1 || daily < per) {
      setError('Use positive whole amounts. The daily limit must cover the per-transaction limit.')
      return
    }
    onSave(per, daily)
  }
  return <Modal title="Edit spending limits" onClose={onClose}>
    <form onSubmit={submit}>
      <div className="modal-body form-grid">
        <p>Changes create a new grant version for {agent.name}.</p>
        <label>Per-Transaction Limit (USDC)<input type="number" name="per" min="1" required defaultValue={agent.perTransaction} /></label>
        <label>Daily Spending Limit (USDC)<input type="number" name="daily" min="1" required defaultValue={agent.daily} /></label>
        {error && <p className="form-error" role="alert">{error}</p>}
      </div>
      <div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Save limits</button></div>
    </form>
  </Modal>
}
