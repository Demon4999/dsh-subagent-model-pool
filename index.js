/** Host half of the subagent model pool bundle. */
import { randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'

export const inject = ['tools', 'subagents', 'agents', 'llm']

async function loadSchema() {
  try {
    const loaded = await import('@deepseek-ai/schemastery')
    return loaded.default
  } catch {
    // Workspace bundles are linked from outside the profile's node_modules.
    // Resolve the Host's own schema package from the active profile instead.
  }
  const profileDir = process.env.DSH_PROFILE_DIR || path.join(homedir(), '.dsh', 'profiles', 'desktop')
  const requireFromProfile = createRequire(path.join(profileDir, 'package.json'))
  const packageJson = requireFromProfile.resolve('@deepseek-ai/schemastery/package.json')
  const entry = path.join(path.dirname(packageJson), 'lib', 'index.mjs')
  const loaded = await import(pathToFileURL(entry).href)
  return loaded.default
}

const z = await loadSchema()

export const Config = z.object({
  pools: z
    .array(
      z.object({
        role: z.string().required(),
        models: z.array(z.string()).default([]),
      }),
    )
    .default([])
    .volatile(),
  // User-defined subagent profiles. A profile may also override an installed
  // host preset (same id) without modifying the host preset declaration.
  profiles: z
    .array(
      z.object({
        id: z.string().required(),
        name: z.string().default(''),
        description: z.string().default(''),
        identity: z.string().default(''),
        instructions: z.string().default(''),
        basePreset: z.string().default('default'),
        models: z.array(z.string()).default([]),
        enabled: z.boolean().default(true),
      }),
    )
    .default([])
    .volatile(),
  timeoutSeconds: z.number().min(5).max(600).default(120).volatile(),
  fallbackToParent: z.boolean().default(true).volatile(),
})

const TOOL_NAME = 'subagent'
const NAME_PATTERN = /^[a-z][a-z0-9-]{0,31}$/
const MAX_HISTORY_LINES = 6
const MAX_NOTICE_SUMMARY = 160

function messageOf(error) {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}

function routeKey(route) {
  return `${route.provider}\u0000${route.model}`
}

function routeLabel(route) {
  return `${route.provider}/${route.model}`
}

function parseRoute(raw) {
  if (typeof raw !== 'string') return undefined
  const text = raw.trim()
  if (!text) return undefined
  // Preferred visual-editor form: provider::model (model ids may contain slashes).
  const separator = text.indexOf('::')
  if (separator > 0) {
    const provider = text.slice(0, separator).trim()
    const model = text.slice(separator + 2).trim()
    if (provider && model) return { provider, model }
  }
  // Accept the two JSON forms too, so existing values survive manual edits.
  if (text.startsWith('[') || text.startsWith('{')) {
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed) && typeof parsed[0] === 'string' && typeof parsed[1] === 'string') {
        return { provider: parsed[0], model: parsed[1] }
      }
      if (parsed && typeof parsed === 'object' && typeof parsed.provider === 'string' && typeof parsed.model === 'string') {
        return { provider: parsed.provider, model: parsed.model }
      }
    } catch {
      return undefined
    }
  }
  return undefined
}

function bounded(text, max = 260) {
  const value = String(text ?? '').replace(/\s+/g, ' ').trim()
  return value.length <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`
}

function readPools(config) {
  try {
    const rows = config.pools.get()
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

function readProfiles(config) {
  try {
    const rows = config.profiles.get()
    return Array.isArray(rows) ? rows : []
  } catch {
    return []
  }
}

function readTimeoutMs(config) {
  let seconds = 120
  try {
    seconds = Number(config.timeoutSeconds.get())
  } catch {
    /* keep default */
  }
  if (!Number.isFinite(seconds)) seconds = 120
  seconds = Math.min(600, Math.max(5, seconds))
  return seconds * 1000
}

function readFallbackToParent(config) {
  try {
    return config.fallbackToParent.get() !== false
  } catch {
    return true
  }
}

function readAllowedRoutes(ctx) {
  try {
    const policy = ctx.get('subagentModelSelection')
    if (!policy || typeof policy.allowedRoutes !== 'function') return undefined
    const routes = policy.allowedRoutes()
    return Array.isArray(routes) ? routes : undefined
  } catch (error) {
    ctx.logger?.warn?.(`[subagent-model-pool] failed to read subagent route policy: ${messageOf(error)}`)
    return []
  }
}

async function isInCatalog(ctx, route) {
  try {
    if (typeof ctx.llm?.isModelInCatalog === 'function') {
      return (await ctx.llm.isModelInCatalog(route.provider, route.model)) !== false
    }
    const models = await ctx.llm?.listModels?.(route.provider)
    if (Array.isArray(models)) {
      return models.some(model => (typeof model === 'string' ? model : model?.id) === route.model)
    }
  } catch {
    return false
  }
  return true
}

async function resolveRole(ctx, config, args) {
  const explicitPreset = typeof args.agent_preset === 'string' && args.agent_preset.trim()
    ? args.agent_preset.trim()
    : undefined
  const explicitRole = typeof args.role === 'string' && args.role.trim() ? args.role.trim() : undefined
  if (explicitPreset && explicitRole && explicitPreset !== explicitRole) {
    throw new Error('`role` and `agent_preset` name different roles; pass only one of them')
  }
  const role = explicitRole || explicitPreset || 'default'
  const profile = readProfiles(config).find(item => item && item.id === role)
  if (role === 'default') return { role, agentPreset: undefined, profile }

  if (profile) {
    if (profile.enabled === false) {
      throw new Error(`Role "${role}" is disabled in 设置 → 子代理模型池`)
    }
    const base = typeof profile.basePreset === 'string' && profile.basePreset.trim()
      ? profile.basePreset.trim()
      : 'default'
    if (base === 'default') return { role, agentPreset: undefined, profile }
    const presets = await listPresets(ctx)
    const found = presets.find(preset => preset.id === base)
    if (!found) {
      const available = presets.filter(preset => !preset.broken).map(preset => preset.id)
      throw new Error(`Unknown base preset "${base}" for role "${role}". Available presets: ${available.length ? available.join(', ') : '(none)'}`)
    }
    if (found.broken) {
      throw new Error(`Base preset "${base}" for role "${role}" is unavailable: ${messageOf(found.broken)}`)
    }
    return { role, agentPreset: base, profile }
  }

  let presets = []
  try {
    presets = (await ctx.agentPresets?.list?.()) || []
  } catch (error) {
    throw new Error(`Cannot validate role "${role}" because the agent preset list is unavailable: ${messageOf(error)}`)
  }
  const found = presets.find(preset => preset.id === role)
  if (!found) {
    const available = presets.filter(preset => !preset.broken).map(preset => preset.id)
    throw new Error(`Unknown role "${role}". Available roles: default${available.length ? `, ${available.join(', ')}` : ''}`)
  }
  if (found.broken) {
    throw new Error(`Role "${role}" is an unavailable agent preset: ${messageOf(found.broken)}`)
  }
  return { role, agentPreset: role }
}

async function listPresets(ctx) {
  try {
    return (await ctx.agentPresets?.list?.()) || []
  } catch (error) {
    throw new Error(`Cannot read the agent preset list: ${messageOf(error)}`)
  }
}

function fallbackName(base, ordinal) {
  const suffix = `-fb${ordinal}`
  const head = base.slice(0, 32 - suffix.length).replace(/-+$/g, '')
  return `${head || 'agent'}${suffix}`
}

function makeParentRoute(parent) {
  try {
    const selection = parent.model.current()
    if (selection && typeof selection.provider === 'string' && typeof selection.model === 'string') {
      return { provider: selection.provider, model: selection.model }
    }
  } catch {
    /* parent may be closing */
  }
  return undefined
}

function makeNotice(parent, payload, ctx) {
  const summary = bounded(payload.header, MAX_NOTICE_SUMMARY)
  const content = [{ type: 'text', text: payload.header }]
  if (payload.attribution) content.push({ type: 'text', text: payload.attribution })
  if (payload.fallbackChild) content.push({ type: 'text', text: `Fallback child: ${payload.fallbackChild}.` })

  const texts = []
  const blocks = Array.isArray(payload.output) ? payload.output : []
  for (const block of blocks) {
    if (block && block.type === 'text' && typeof block.text === 'string' && block.text.length > 0) {
      texts.push({ type: 'text', text: block.text })
    }
  }
  if (texts.length === 0) {
    content.push({ type: 'text', text: 'It left no closing message.' })
  } else {
    content.push({ type: 'text', text: 'Its closing message:' })
    content.push(...texts)
  }
  if (payload.diagnostic) content.push({ type: 'text', text: bounded(payload.diagnostic, 4000) })

  return {
    id: randomUUID(),
    role: 'user',
    content,
    source: {
      kind: 'subagent-settled',
      form: 'notice',
      summary,
      stopReason: payload.stopReason,
      senderSessionId: payload.senderSessionId,
    },
  }
}

function historyText(history) {
  if (!history.length) return ''
  const rows = history.slice(-MAX_HISTORY_LINES).map(row => `${row.label}: ${row.outcome}`)
  const omitted = history.length - rows.length
  return `${omitted > 0 ? `(${omitted} earlier) ` : ''}${rows.join(' | ')}`
}

function describeAttempt(attempt, role, total) {
  const where = attempt.origin === 'parent'
    ? 'parent fallback'
    : `pool candidate ${attempt.index + 1}/${total}`
  return `${routeLabel(attempt.route)} (${where} for role "${role}")`
}

function attachRun(state, ctx, parent, agentPreset, requestedName) {
  const run = {
    parent,
    parentId: parent.id,
    aborted: false,
    controllers: new Set(),
    activations: new Set(),
    startedCount: 0,
    firstStartedName: undefined,
    abort() {
      if (run.aborted) return
      run.aborted = true
      for (const controller of run.controllers) {
        try { controller.abort() } catch { /* ignore */ }
      }
      for (const activation of run.activations) {
        try { Promise.resolve(activation.dispose()).catch(() => {}) } catch { /* ignore */ }
      }
    },
  }
  state.runs.add(run)
  return run
}

function cleanupRun(state, run) {
  state.runs.delete(run)
  run.controllers.clear()
  run.activations.clear()
}

async function startAttempt(ctx, state, run, plan, attempt, role, agentPreset, description, prompt, requestedName) {
  if (state.disposed || run.aborted) return null
  const controller = new AbortController()
  run.controllers.add(controller)

  let childName = requestedName
  if (requestedName && run.startedCount > 0) childName = fallbackName(requestedName, run.startedCount + 1)

  const spec = {
    provider: 'spawn',
    label: description,
    ...(childName ? { name: childName } : {}),
    prompt: [{ type: 'text', text: prompt }],
    parent: run.parent,
    ...(agentPreset ? { agentPreset } : {}),
    // Pool candidates carry an explicit route. The parent fallback deliberately
    // omits agentOptions so the child inherits the parent's current model without
    // needing that route to be allow-listed for explicit selection.
    ...(attempt.kind === 'explicit' ? { agentOptions: { provider: attempt.route.provider, model: attempt.route.model } } : {}),
    signal: controller.signal,
    delivery: 'caller',
  }

  try {
    const activation = await ctx.subagents.startActivation(spec)
    if (state.disposed || run.aborted) {
      try { Promise.resolve(activation.dispose()).catch(() => {}) } catch { /* ignore */ }
      run.controllers.delete(controller)
      return null
    }
    run.startedCount += 1
    if (!run.firstStartedName) run.firstStartedName = activation.name
    run.activations.add(activation)
    return { attempt, activation, controller, label: routeLabel(attempt.route), origin: attempt.origin, kind: attempt.kind }
  } catch (error) {
    run.controllers.delete(controller)
    if (state.disposed || run.aborted) return null
    plan.history.push({ label: routeLabel(attempt.route), outcome: `could not start: ${bounded(messageOf(error), 180)}` })
    return null
  }
}

async function startNext(ctx, state, run, plan, role, agentPreset, description, prompt, requestedName) {
  while (plan.attempts.length > 0) {
    if (state.disposed || run.aborted) return null
    const attempt = plan.attempts.shift()
    const started = await startAttempt(ctx, state, run, plan, attempt, role, agentPreset, description, prompt, requestedName)
    if (started) return started
  }
  return null
}

function waitAttempt(run, started, timeoutMs) {
  const { activation, controller } = started
  return new Promise(resolve => {
    let settled = false
    let timer
    const finish = value => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      resolve(value)
    }

    timer = setTimeout(() => {
      if (settled) return
      try { controller.abort() } catch { /* ignore */ }
      let cleanup = Promise.resolve()
      try { cleanup = Promise.resolve(activation.dispose()) } catch { /* ignore */ }
      Promise.race([cleanup.catch(() => {}), new Promise(done => setTimeout(done, 4000))])
        .then(() => Promise.race([activation.result.catch(() => {}), new Promise(done => setTimeout(done, 4000))]))
        .catch(() => {})
        .finally(() => finish({ timedOut: true }))
    }, timeoutMs)

    activation.result.then(
      result => finish({ result }),
      error => finish({ error }),
    )
  })
}

async function deliverFinal(ctx, state, run, payload) {
  if (state.disposed || run.aborted) return
  let live = false
  try { live = ctx.agents.get(run.parentId) === run.parent } catch { /* ignore */ }
  if (!live) return
  try {
    const pending = run.parent.followup(makeNotice(run.parent, payload, ctx))
    if (pending && typeof pending.catch === 'function') pending.catch(error => {
      ctx.logger?.warn?.(`[subagent-model-pool] could not deliver notice to ${run.parentId}: ${messageOf(error)}`)
    })
  } catch (error) {
    ctx.logger?.warn?.(`[subagent-model-pool] could not deliver notice to ${run.parentId}: ${messageOf(error)}`)
  }
}

async function continueRun(ctx, state, run, plan, first, role, agentPreset, description, prompt, requestedName, timeoutMs) {
  let current = first
  let lastStop = 'error'
  let lastDiagnostic = ''
  const total = plan.total

  try {
    while (current) {
      const outcome = await waitAttempt(run, current, timeoutMs)
      run.activations.delete(current.activation)
      run.controllers.delete(current.controller)
      if (state.disposed || run.aborted) return
      let live = false
      try { live = ctx.agents.get(run.parentId) === run.parent } catch { /* ignore */ }
      if (!live) return

      if (!outcome.timedOut && outcome.result && outcome.result.stopReason === 'completed') {
        const display = run.firstStartedName || current.activation.name
        const attributionParts = [`Model: ${current.label} (${describeAttempt(current.attempt, role, total)}).`]
        if (plan.history.length) attributionParts.push(`Succeeded after: ${historyText(plan.history)}.`)
        const fallbackChild = display !== current.activation.name ? current.activation.name : undefined
        await deliverFinal(ctx, state, run, {
          header: `Background subagent ${display} finished.`,
          attribution: bounded(attributionParts.join(' '), 1800),
          ...(fallbackChild ? { fallbackChild } : {}),
          output: outcome.result.output,
          stopReason: 'completed',
          senderSessionId: current.activation.childId,
        })
        return
      }

      if (!outcome.timedOut && outcome.result && (outcome.result.stopReason === 'max-tokens' || outcome.result.stopReason === 'refusal')) {
        const display = run.firstStartedName || current.activation.name
        const fallbackChild = display !== current.activation.name ? current.activation.name : undefined
        const attributionParts = [`Model: ${current.label} (${describeAttempt(current.attempt, role, total)}).`]
        if (plan.history.length) attributionParts.push(`Earlier attempts: ${historyText(plan.history)}.`)
        await deliverFinal(ctx, state, run, {
          header: `Background subagent ${display} ended with status: ${outcome.result.stopReason}.`,
          attribution: bounded(attributionParts.join(' '), 1800),
          ...(fallbackChild ? { fallbackChild } : {}),
          output: outcome.result.output,
          diagnostic: outcome.result.diagnostic,
          stopReason: outcome.result.stopReason,
          senderSessionId: current.activation.childId,
        })
        return
      }

      const result = outcome.result
      const diagnostic = outcome.timedOut
        ? `Timed out after ${Math.round(timeoutMs / 1000)}s.`
        : outcome.error
          ? messageOf(outcome.error)
          : result?.diagnostic || `Subagent ended with status: ${result?.stopReason || 'error'}.`
      lastStop = result?.stopReason === 'aborted' && !outcome.timedOut ? 'aborted' : 'error'
      lastDiagnostic = bounded(diagnostic, 1000)
      plan.history.push({ label: current.label, outcome: bounded(diagnostic, 180) })

      const next = await startNext(ctx, state, run, plan, role, agentPreset, description, prompt, requestedName)
      if (!next) {
        const display = run.firstStartedName || current.activation.name
        await deliverFinal(ctx, state, run, {
          header: `Background subagent ${display} failed.`,
          attribution: bounded(`All configured routes failed. Attempts: ${historyText(plan.history)}.`, 1800),
          output: result?.output,
          diagnostic: lastDiagnostic,
          stopReason: 'error',
          senderSessionId: current.activation.childId,
        })
        return
      }
      current = next
    }

    // No activation was ever started (all start attempts failed).
    const display = requestedName || 'subagent'
    await deliverFinal(ctx, state, run, {
      header: `Background subagent ${display} failed to start.`,
      attribution: bounded(`No configured route could start. Attempts: ${historyText(plan.history)}.`, 1800),
      stopReason: 'error',
      senderSessionId: randomUUID(),
    })
  } catch (error) {
    const display = run.firstStartedName || requestedName || 'subagent'
    await deliverFinal(ctx, state, run, {
      header: `Background subagent ${display} failed.`,
      attribution: bounded(`Internal orchestration error: ${messageOf(error)}. Attempts: ${historyText(plan.history)}.`, 1800),
      diagnostic: lastDiagnostic || messageOf(error),
      stopReason: 'error',
      senderSessionId: randomUUID(),
    })
  } finally {
    cleanupRun(state, run)
  }
}

async function buildPlan(ctx, config, parent, role, profile) {
  const plan = { attempts: [], history: [], total: 0 }
  const rows = readPools(config)
  const row = rows.find(item => item && item.role === role)
  const configured = profile && Array.isArray(profile.models)
    ? profile.models
    : (row && Array.isArray(row.models) ? row.models : [])

  const allowed = readAllowedRoutes(ctx)
  const allowedSet = allowed === undefined ? undefined : new Set(allowed.map(routeKey))
  const parentRoute = makeParentRoute(parent)
  const scheduled = new Set()

  for (const raw of configured) {
    const route = parseRoute(raw)
    if (!route) {
      plan.history.push({ label: bounded(String(raw ?? ''), 60) || '(empty)', outcome: 'invalid model entry (use provider::model)' })
      continue
    }
    const key = routeKey(route)
    if (scheduled.has(key)) continue
    if (allowedSet === undefined) {
      if (!parentRoute || key !== routeKey(parentRoute)) {
        plan.history.push({ label: routeLabel(route), outcome: 'not allowed by host subagent route policy (enable allowed models or use the parent route)' })
        continue
      }
    } else if (!allowedSet.has(key)) {
      plan.history.push({ label: routeLabel(route), outcome: 'not in host subagent allowed model routes' })
      continue
    }
    if (!(await isInCatalog(ctx, route))) {
      plan.history.push({ label: routeLabel(route), outcome: 'not present in the current model catalog' })
      continue
    }
    scheduled.add(key)
    plan.attempts.push({ kind: 'explicit', route, origin: (row || profile) ? 'pool' : 'parent', index: plan.attempts.length })
  }

  if (readFallbackToParent(config) && parentRoute) {
    const key = routeKey(parentRoute)
    if (!scheduled.has(key)) {
      scheduled.add(key)
      plan.attempts.push({ kind: 'inherit', route: parentRoute, origin: 'parent', index: plan.attempts.length })
    }
  }

  plan.total = plan.attempts.length
  return plan
}

function buildChildPrompt(prompt, profile) {
  if (!profile) return prompt
  const identity = typeof profile.identity === 'string' ? profile.identity.trim() : ''
  const instructions = typeof profile.instructions === 'string' ? profile.instructions.trim() : ''
  if (!identity && !instructions) return prompt
  const parts = ['[Subagent profile — follow this for the whole task]']
  if (identity) parts.push(`Identity / role: ${identity}`)
  if (instructions) parts.push(`Custom instructions:\n${instructions}`)
  parts.push('Keep this identity and these instructions throughout the task, unless they conflict with higher-priority safety rules.')
  parts.push('', '[Task]', prompt)
  return parts.join('\n')
}

function profileSummary(profiles) {
  return profiles
    .filter(profile => profile && profile.enabled !== false)
    .map(profile => {
      const label = typeof profile.name === 'string' && profile.name.trim() ? profile.name.trim() : profile.id
      const identity = typeof profile.identity === 'string' && profile.identity.trim() ? `, ${profile.identity.trim()}` : ''
      return `${profile.id} (${label}${identity})`
    })
}

function makeToolDefinition(ctx, parent, config, state) {
  const customRoles = profileSummary(readProfiles(config))
  return {
    name: TOOL_NAME,
    host: 'independent',
    description: [
      'Delegate a self-contained task to a subagent through the configured role model pool.',
      'Provide `description` (short label) and `prompt` (complete task instructions).',
      'Optional `role` selects a pool row: "default", a custom subagent profile id, or an installed agent preset id. `agent_preset` is accepted as a compatibility alias.',
      customRoles.length ? `Custom subagent profiles: ${customRoles.join('; ')}. Use their id as role.` : 'No custom subagent profiles are configured yet; the user can create and edit them in 设置 → 子代理模型池.',
      'The tool returns immediately with the child name. The runtime delivers one completion notice asynchronously, naming the model that actually ran and any fallback chain.',
      'Candidates are tried in order; a retryable model error, timeout, or start failure automatically moves to the next candidate. After the pool is exhausted the plugin may fall back once to the parent agent\'s current model (configurable). Host route authorization and catalog availability are enforced.',
    ].join(' '),
    parameters: {
      type: 'object',
      additionalProperties: false,
      required: ['description', 'prompt'],
      properties: {
        description: { type: 'string', description: 'Short task label (3-5 words).' },
        prompt: { type: 'string', description: 'Complete, self-contained instructions for the subagent.' },
        name: {
          type: 'string',
          description: 'Optional unique child name: 1-32 lowercase letters, digits, or hyphens, starting with a letter, and not "lead".',
        },
        role: {
          type: 'string',
          description: 'Optional role key: "default", a custom subagent profile id, or an installed agent preset id. Omit to use the default role.',
        },
        agent_preset: {
          type: 'string',
          description: 'Optional preset id; compatibility alias for role. Do not pass a different value from role.',
        },
      },
    },
    output: {
      schema: {
        type: 'object',
        required: ['kind', 'name'],
        additionalProperties: false,
        properties: {
          kind: { type: 'string' },
          name: { type: 'string' },
        },
      },
      render: (_args, value) => [{
        type: 'text',
        text: `Started ${String(value?.name ?? 'subagent')}. The runtime will deliver a completion notice with the model used and any fallback details.`,
      }],
    },
    isConcurrencySafe: () => true,
    async execute(args, exec) {
      if (!args || typeof args !== 'object') throw new Error('subagent arguments must be an object')
      const description = typeof args.description === 'string' ? args.description.trim() : ''
      const prompt = typeof args.prompt === 'string' ? args.prompt : ''
      if (!description) throw new Error('`description` is required')
      if (!prompt.trim()) throw new Error('`prompt` is required')
      const requestedName = typeof args.name === 'string' && args.name.length > 0 ? args.name : undefined
      if (requestedName !== undefined) {
        if (!NAME_PATTERN.test(requestedName) || requestedName === 'lead') {
          throw new Error('`name` must be 1-32 lowercase letters, digits, or hyphens, start with a letter, and not be "lead"')
        }
      }

      const { role, agentPreset, profile } = await resolveRole(ctx, config, args)
      const timeoutMs = readTimeoutMs(config)
      const plan = await buildPlan(ctx, config, parent, role, profile)
      const childPrompt = buildChildPrompt(prompt, profile)
      if (plan.attempts.length === 0) {
        const details = historyText(plan.history)
        throw new Error(`No usable model route for role "${role}"${details ? `: ${details}` : '; configure a candidate pool in 设置 → 子代理模型池 and enable the route in host subagent settings'}`)
      }

      const run = attachRun(state, ctx, parent, agentPreset, requestedName)
      const started = await startNext(ctx, state, run, plan, role, agentPreset, description, childPrompt, requestedName)
      if (!started) {
        cleanupRun(state, run)
        const details = historyText(plan.history)
        throw new Error(`Could not start a subagent for role "${role}"${details ? `: ${details}` : ''}`)
      }

      void continueRun(ctx, state, run, plan, started, role, agentPreset, description, childPrompt, requestedName, timeoutMs)
      return { kind: 'activation', name: started.activation.name }
    },
  }
}

export function apply(ctx, config) {
  const state = {
    disposed: false,
    tools: new Map(),
    runs: new Set(),
  }

  const abortRunsFor = parentId => {
    for (const run of [...state.runs]) {
      if (run.parentId === parentId) run.abort()
    }
  }

  const registerFor = agent => {
    if (state.disposed || !agent || state.tools.has(agent.id)) return
    try {
      const disposable = agent.ctx.tools.register(makeToolDefinition(ctx, agent, config, state))
      state.tools.set(agent.id, { agent, dispose: disposable })
    } catch (error) {
      ctx.logger?.warn?.(`[subagent-model-pool] could not register tool for ${agent.id}: ${messageOf(error)}`)
    }
  }

  for (const agent of ctx.agents.list()) registerFor(agent)

  ctx.on('agent/created', ({ agent }) => registerFor(agent))
  ctx.on('agent/disposed', ({ agent }) => {
    const entry = state.tools.get(agent.id)
    if (entry) {
      try { entry.dispose() } catch { /* ignore */ }
      state.tools.delete(agent.id)
    }
    abortRunsFor(agent.id)
  })

  ctx.effect(() => () => {
    state.disposed = true
    for (const run of [...state.runs]) run.abort()
    state.runs.clear()
    for (const entry of state.tools.values()) {
      try { entry.dispose() } catch { /* ignore */ }
    }
    state.tools.clear()
  }, 'subagent-model-pool.lifecycle')
}
