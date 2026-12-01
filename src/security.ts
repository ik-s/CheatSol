export type Permission = 'Active' | 'Revoked'
export type CheckResult = 'Passed' | 'Failed' | 'Pending'
export type Status = 'Settled' | 'Blocked' | 'Previewed'
export type Scenario = 'A' | 'B' | 'C'

export interface Agent {
  id: string
  name: string
  wallet: string
  assets: string[]
  market: string
  perTransaction: number
  daily: number
  used: number
  expires: string
  version: number
  status: Permission
}

export interface Check {
  label: string
  result: CheckResult
  detail: string
}

export interface Evidence {
  time: string
  title: string
  detail: string
  permission: Permission
  version: number
  approval: string | null
  outcome: string
  tone?: 'success' | 'warning' | 'danger'
}

export interface Trade {
  id: string
  agentId: string
  asset: string
  amount: number
  units: number
  market: string
  time: string
  previewVersion: number
  status: Status
  checks: Check[]
  evidence: Evidence[]
}

export interface Incident {
  id: string
  tradeId: string
  type: string
}

export interface Workspace {
  agents: Agent[]
  trades: Trade[]
  incidents: Incident[]
  scenario: Scenario | null
  nextId: number
}

export const scenarios = [
  { id: 'A', name: 'Normal settlement', detail: 'Preview and execute a 10,000 USDC AAPLx purchase.' },
  { id: 'B', name: 'Execution after revocation', detail: 'Revoke the grant after preview and block execution of the approved trade.' },
  { id: 'C', name: 'Daily limit exceeded', detail: 'Request 10,000 USDC with 25,000 USDC already used out of 30,000.' },
] as const

export const money = (amount: number) => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount)
export const demoDate = '2026-12-01'
const checkLabels = ['Grant Validity', 'Grant Version', 'Allowed Asset', 'Allowed Market', 'Per-Transaction Limit', 'Daily Spending Limit']
const pendingChecks = () => checkLabels.map((label): Check => ({ label, result: 'Pending', detail: 'Evaluated at execution' }))

function event(agent: Agent, time: string, title: string, detail: string, approval: string | null, outcome: string, tone?: Evidence['tone']): Evidence {
  return { time, title, detail, permission: agent.status, version: agent.version, approval, outcome, tone }
}

function preview(agent: Agent, id: string, asset: string, amount: number, market: string, times: [string, string, string]): Trade {
  const approval = 'SIG-' + id.slice(3) + '-MX'
  return {
    id, agentId: agent.id, asset, amount, market, units: amount / 200, time: times[0],
    previewVersion: agent.version, status: 'Previewed', checks: pendingChecks(),
    evidence: [
      event(agent, times[0], 'Trade requested', 'The agent submitted an RWA purchase request.', null, 'Awaiting market approval'),
      event(agent, times[1], 'Market approved and signed', 'The market signed the proposed asset exchange.', approval, 'Market approval recorded'),
      event(agent, times[2], 'Transaction Preview passed', 'Simulation estimated the payment and asset receipt. The grant will be checked again at execution.', approval, 'Simulated asset changes available', 'success'),
    ],
  }
}

function guard(trade: Trade, agent: Agent): Check[] {
  const checks: [boolean, string, string][] = [
    [agent.status === 'Active' && agent.expires >= demoDate, 'Grant is active and within its validity period.', agent.status === 'Revoked' ? 'The grant was revoked.' : 'The grant has expired.'],
    [trade.previewVersion === agent.version, 'The signed request matches the current grant version.', `Signed with v${trade.previewVersion}. Current grant is v${agent.version}.`],
    [agent.assets.includes(trade.asset), `${trade.asset} is allowed.`, `${trade.asset} is outside the grant.`],
    [agent.market === trade.market, `${trade.market} is allowed.`, `${trade.market} is outside the grant.`],
    [trade.amount <= agent.perTransaction, `${money(trade.amount)} / ${money(agent.perTransaction)} USDC.`, `Request exceeds the ${money(agent.perTransaction)} USDC transaction limit.`],
    [agent.used + trade.amount <= agent.daily, `Projected usage is ${money(agent.used + trade.amount)} / ${money(agent.daily)} USDC.`, `Projected usage is ${money(agent.used + trade.amount)} USDC against a ${money(agent.daily)} USDC limit.`],
  ]
  return checks.map(([passed, success, failure], index) => ({
    label: checkLabels[index], result: passed ? 'Passed' : 'Failed', detail: passed ? success : failure,
  }))
}

export function executeTrade(state: Workspace, id: string, time = '12:00:08'): Workspace {
  const trade = state.trades.find((item) => item.id === id)
  if (!trade || trade.status !== 'Previewed') return state
  const agent = state.agents.find((item) => item.id === trade.agentId)
  if (!agent) return state

  const checks = guard(trade, agent)
  const failed = checks.find((check) => check.result === 'Failed')
  const status = failed ? 'Blocked' : 'Settled'
  const approval = trade.evidence[1].approval
  const execution: Trade = {
    ...trade, status, checks, evidence: [
      ...trade.evidence,
      event(agent, time, 'Execution attempted', 'The previously signed request was submitted for simulated execution.', approval, 'Grant Guard evaluating'),
      event(agent, time, failed ? 'Grant Guard blocked execution' : 'Grant Guard passed and trade settled',
        failed?.detail ?? 'All six execution-time grant checks passed.', approval,
        failed ? 'Rejected · 0 USDC settled' : `Settled · ${money(trade.amount)} USDC`, failed ? 'danger' : 'success'),
    ],
  }
  const type = agent.status === 'Revoked' ? 'Execution after revocation'
    : failed?.label === 'Daily Spending Limit' ? 'Daily limit exceeded' : 'Grant policy violation'

  return {
    ...state,
    agents: failed ? state.agents : state.agents.map((item) => item.id === agent.id ? { ...item, used: item.used + trade.amount } : item),
    trades: state.trades.map((item) => item.id === id ? execution : item),
    incidents: failed ? [{ id: 'INC-' + id.slice(3), tradeId: id, type }, ...state.incidents] : state.incidents,
  }
}

export function revokeGrant(state: Workspace, agentId: string, time = '12:00:05'): Workspace {
  const agent = state.agents.find((item) => item.id === agentId)
  if (!agent || agent.status === 'Revoked') return state
  const revoked: Agent = { ...agent, status: 'Revoked', version: agent.version + 1 }
  return {
    ...state,
    agents: state.agents.map((item) => item.id === agentId ? revoked : item),
    trades: state.trades.map((trade) => trade.agentId === agentId && trade.status === 'Previewed' ? {
      ...trade, evidence: [...trade.evidence,
        event(revoked, time, 'Grant revoked by operator', 'The operator revoked the agent’s trading permission while the market signature was still outstanding for execution.', trade.evidence[1].approval, 'Grant revoked', 'warning'),
      ],
    } : trade),
  }
}

export function updateLimits(state: Workspace, agentId: string, perTransaction: number, daily: number): Workspace {
  return {
    ...state,
    agents: state.agents.map((agent) => agent.id === agentId && (agent.perTransaction !== perTransaction || agent.daily !== daily)
      ? { ...agent, perTransaction, daily, version: agent.version + 1 }
      : agent),
  }
}

export function requestTrade(state: Workspace, agentId: string, asset: string, amount: number, market: string): Workspace {
  const agent = state.agents.find((item) => item.id === agentId)
  if (!agent) return state
  const trade = preview(agent, 'TX-' + state.nextId, asset, amount, market, ['12:00:00', '12:00:01', '12:00:02'])
  return { ...state, nextId: state.nextId + 1, trades: [trade, ...state.trades] }
}

export function initialWorkspace(): Workspace {
  const agents: Agent[] = [
    { id: 'atlas', name: 'Atlas Execution', wallet: '7GqKfDx8Lp3bTUsCMaRPJ1Vf4vxpuBqmjkTDdX9mV3qA', assets: ['AAPLx', 'NVDAx'], market: 'Ondo Global Markets', perTransaction: 15_000, daily: 50_000, used: 18_500, expires: '2027-01-31', version: 3, status: 'Active' },
    { id: 'meridian', name: 'Meridian Treasury', wallet: '9LpYs3JSKQj21BEUYUM1tTajgWDZ9u6vPX7TKt2Kk7Pe', assets: ['TSLAx', 'AAPLx'], market: 'Ondo Global Markets', perTransaction: 10_000, daily: 30_000, used: 25_000, expires: '2027-02-28', version: 2, status: 'Active' },
    { id: 'vector', name: 'Vector Markets', wallet: '4XmsydHfQeP5JECsbJZvNx3YeGnyd9c9HRDeVqXr8dNm', assets: ['NVDAx', 'TSLAx'], market: 'Ondo Global Markets', perTransaction: 10_000, daily: 25_000, used: 6_400, expires: '2027-01-31', version: 4, status: 'Active' },
  ]
  let state: Workspace = { agents, trades: [], incidents: [], scenario: null, nextId: 1050 }
  for (const [id, agent, asset, amount, time] of [
    ['TX-1046', agents[2], 'TSLAx', 6_400, '09:24:12'],
    ['TX-1047', agents[1], 'TSLAx', 7_500, '10:42:15'],
    ['TX-1048', agents[0], 'AAPLx', 8_500, '11:18:42'],
  ] as const) {
    const trade = preview(agent, id, asset, amount, agent.market, [time, time, time])
    const historicalAgent = { ...agent, used: agent.used - amount }
    state.trades.unshift({ ...trade, status: 'Settled', checks: guard(trade, historicalAgent), evidence: [
      ...trade.evidence, event(agent, time, 'Grant Guard passed and trade settled', 'All six execution-time grant checks passed.', trade.evidence[1].approval, `Settled · ${money(amount)} USDC`, 'success'),
    ] })
  }
  const vector = agents[2]
  const attempt = preview(vector, 'TX-1049', 'NVDAx', 10_000, vector.market, ['11:42:00', '11:42:01', '11:42:02'])
  state = { ...state, trades: [attempt, ...state.trades] }
  return executeTrade(revokeGrant(state, vector.id, '11:42:05'), attempt.id, '11:42:08')
}

export function runScenario(scenario: Scenario): Workspace {
  let state: Workspace = { ...initialWorkspace(), scenario }
  const agent = state.agents[scenario === 'C' ? 1 : 0]
  state = requestTrade(state, agent.id, scenario === 'C' ? 'TSLAx' : 'AAPLx', 10_000, agent.market)
  if (scenario === 'B') state = revokeGrant(state, agent.id)
  return executeTrade(state, state.trades[0].id)
}
