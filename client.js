window.__ModuleLoader__.load({
  id: 'dsh-subagent-model-pool',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useState } = React

    const HOST_POLICY_NS = 'subagent-model-selection-settings'
    const PLUGIN_SECTION_ID = 'subagent-model-pool'

    const CSS = `
.smp-root{display:flex;flex-direction:column;gap:18px;width:100%;max-width:760px;min-width:0;box-sizing:border-box;color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.5}
.smp-root *{box-sizing:border-box}
.smp-head{display:flex;flex-direction:column;gap:6px;min-width:0}
.smp-title{margin:0;font-size:18px;line-height:26px;font-weight:600;letter-spacing:-.01em}
.smp-sub{margin:0;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary);max-width:640px}
.smp-banner{display:flex;align-items:flex-start;gap:9px;padding:10px 12px;border-radius:var(--dsw-radius-lg,10px);font-size:12.5px;line-height:19px;overflow-wrap:anywhere}
.smp-banner-info{border:0.5px solid var(--dsw-alias-border-l2);background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent);color:var(--dsw-alias-label-secondary)}
.smp-banner-warn{border:0.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent);color:var(--dsw-alias-label-primary)}
.smp-banner-error{border:0.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent);color:var(--dsw-alias-label-primary)}
.smp-banner-dot{flex:none;width:7px;height:7px;margin-top:6px;border-radius:50%;background:currentColor;opacity:.7}
.smp-banner-warn .smp-banner-dot{background:var(--dsw-alias-state-warn-primary);opacity:1}
.smp-banner-error .smp-banner-dot{background:var(--dsw-alias-state-error-primary);opacity:1}
.smp-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-bg-layer-1)}
.smp-role-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;min-width:0}
.smp-role-main{display:flex;flex-direction:column;gap:3px;min-width:0}
.smp-role-title{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:0;font-size:14px;line-height:22px;font-weight:600}
.smp-role-id{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;line-height:18px;font-weight:500;padding:1px 6px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent);color:var(--dsw-alias-label-secondary)}
.smp-role-desc{margin:0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.smp-count{flex:none;font-size:12px;line-height:20px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.smp-empty{margin:0;padding:10px 12px;border:0.5px dashed var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,10px);font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary)}
.smp-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.smp-item{display:flex;align-items:center;flex-wrap:wrap;gap:8px;min-width:0;padding:8px 9px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,10px);background:color-mix(in srgb,var(--dsw-alias-label-primary) 2.5%,transparent)}
.smp-order{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;border-radius:50%;font-size:11.5px;font-weight:600;background:color-mix(in srgb,var(--dsw-alias-label-primary) 8%,transparent);color:var(--dsw-alias-label-secondary)}
.smp-route{flex:1 1 190px;min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;line-height:19px;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.smp-tag-warn{flex:none;font-size:11px;line-height:17px;padding:1px 6px;border-radius:999px;white-space:nowrap;color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);border:0.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 28%,transparent)}
.smp-actions{display:flex;align-items:center;gap:2px;margin-inline-start:auto}
.smp-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;appearance:none;margin:0;padding:5px 11px;min-height:30px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:19px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color .12s ease,opacity .12s ease}
.smp-btn:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}
.smp-btn:focus-visible,.smp-input:focus-visible,.smp-select:focus-visible,.smp-check:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-label-primary) 38%,transparent);outline-offset:2px}
.smp-btn:disabled{opacity:.42;cursor:not-allowed}
.smp-btn-primary{background:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-base)}
.smp-btn-primary:hover:not(:disabled){background:var(--dsw-alias-label-primary);opacity:.86}
.smp-btn-icon{width:27px;min-height:27px;padding:0;border-color:transparent;font-size:13px;color:var(--dsw-alias-label-secondary)}
.smp-btn-remove{padding:3px 7px;min-height:27px;border-color:transparent;font-size:12px;color:var(--dsw-alias-label-secondary)}
.smp-btn-remove:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}
.smp-add{display:flex;align-items:center;flex-wrap:wrap;gap:7px;padding-top:1px}
.smp-add-label{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);margin-inline-end:2px}
.smp-input,.smp-select{min-width:0;height:32px;margin:0;padding:0 9px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:19px}
.smp-input::placeholder{color:var(--dsw-alias-label-secondary);opacity:.8}
.smp-add-select{flex:1 1 230px;max-width:100%}
.smp-add-manual{flex:1 1 170px;max-width:100%}
.smp-add-btn{flex:none}
.smp-problem{flex-basis:100%;margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.smp-settings{display:flex;flex-direction:column;gap:14px}
.smp-row{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 16px;min-width:0}
.smp-row-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 260px}
.smp-row-title{font-size:13px;line-height:20px;font-weight:500}
.smp-row-desc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.smp-number{width:92px;flex:none;text-align:right}
.smp-number-wrap{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.smp-check{flex:none;width:16px;height:16px;margin:0;accent-color:var(--dsw-alias-label-primary)}
.smp-check-label{display:flex;align-items:center;gap:8px;font-size:13px;line-height:20px;cursor:pointer;user-select:none}
.smp-footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;padding-top:2px}
.smp-status{display:inline-flex;align-items:center;gap:6px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:0}
.smp-status-dot{width:6px;height:6px;border-radius:50%;background:currentColor;opacity:.55}
.smp-status-dirty{color:var(--dsw-alias-state-warn-primary)}
.smp-status-dirty .smp-status-dot{opacity:1}
.smp-status-saved{color:var(--dsw-alias-label-secondary)}
.smp-footer-actions{display:flex;align-items:center;gap:7px;margin-inline-start:auto}
.smp-loading{display:flex;align-items:center;justify-content:center;min-height:140px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.smp-role-broken{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-warn-primary)}
.smp-head-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0}
.smp-head-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.smp-role-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end}
.smp-badge{display:inline-flex;align-items:center;font-size:11px;line-height:17px;padding:1px 7px;border-radius:999px;border:0.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:color-mix(in srgb,var(--dsw-alias-label-primary) 4%,transparent);white-space:nowrap}
.smp-badge-custom{color:var(--dsw-alias-label-primary);border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 28%,transparent)}
.smp-identity{margin:0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.smp-identity b{font-weight:600;color:var(--dsw-alias-label-secondary);margin-inline-end:4px}
.smp-editor{gap:14px;border-color:color-mix(in srgb,var(--dsw-alias-label-primary) 30%,var(--dsw-alias-border-l2));box-shadow:0 8px 24px rgba(0,0,0,.06)}
.smp-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;min-width:0}
.smp-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.smp-field-full{grid-column:1/-1}
.smp-label{font-size:12.5px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
.smp-label small{font-weight:400;color:var(--dsw-alias-label-secondary);margin-inline-start:5px}
.smp-textarea{width:100%;min-height:86px;resize:vertical;padding:8px 9px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:19px}
.smp-textarea:focus-visible{outline:2px solid color-mix(in srgb,var(--dsw-alias-label-primary) 38%,transparent);outline-offset:2px}
.smp-help{margin:0;font-size:11.5px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.smp-editor-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
.smp-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,transparent)}
.smp-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}
.smp-profile-models{display:flex;flex-direction:column;gap:8px;min-width:0;padding-top:2px}
.smp-profile-models-title{font-size:12.5px;line-height:18px;font-weight:500}
@media (max-width:520px){
  .smp-card{padding:13px}
  .smp-role-head{flex-direction:column;gap:2px}
  .smp-form-grid{grid-template-columns:1fr}
  .smp-add-select,.smp-add-manual{flex-basis:100%}
  .smp-actions{margin-inline-start:0;width:100%;justify-content:flex-end}
  .smp-footer-actions{width:100%}
  .smp-footer-actions .smp-btn{flex:1 1 0}
}
`

    function isChinese(ctx) {
      try {
        const snapshot = ctx.locale && typeof ctx.locale.getLocale === 'function' ? ctx.locale.getLocale() : null
        const locale = snapshot && typeof snapshot === 'object' ? snapshot.active : snapshot
        if (typeof locale === 'string' && locale) return locale.toLowerCase().startsWith('zh')
      } catch (_) {
        /* fall through to browser language */
      }
      try {
        const language = typeof navigator !== 'undefined' && navigator ? navigator.language : ''
        return String(language || '').toLowerCase().startsWith('zh')
      } catch (_) {
        return true
      }
    }

    function routeValue(route) {
      return `${route.provider}::${route.model}`
    }

    function parseRoute(raw) {
      if (typeof raw !== 'string') return undefined
      const text = raw.trim()
      if (!text) return undefined
      const separator = text.indexOf('::')
      if (separator > 0) {
        const provider = text.slice(0, separator).trim()
        const model = text.slice(separator + 2).trim()
        if (provider && model) return { provider, model }
      }
      if (text.startsWith('[') || text.startsWith('{')) {
        try {
          const parsed = JSON.parse(text)
          if (Array.isArray(parsed) && typeof parsed[0] === 'string' && typeof parsed[1] === 'string') {
            return { provider: parsed[0], model: parsed[1] }
          }
          if (parsed && typeof parsed === 'object' && typeof parsed.provider === 'string' && typeof parsed.model === 'string') {
            return { provider: parsed.provider, model: parsed.model }
          }
        } catch (_) {
          return undefined
        }
      }
      return undefined
    }

    function normalizeProfile(raw) {
      if (!raw || typeof raw.id !== 'string' || !raw.id) return null
      return {
        id: raw.id,
        name: typeof raw.name === 'string' ? raw.name : '',
        description: typeof raw.description === 'string' ? raw.description : '',
        identity: typeof raw.identity === 'string' ? raw.identity : '',
        instructions: typeof raw.instructions === 'string' ? raw.instructions : '',
        basePreset: typeof raw.basePreset === 'string' && raw.basePreset ? raw.basePreset : 'default',
        models: Array.isArray(raw.models) ? raw.models.filter(item => typeof item === 'string') : [],
        enabled: raw.enabled !== false,
      }
    }

    function snapshot(pools, timeoutSeconds, fallbackToParent, profiles) {
      return JSON.stringify({
        pools: (pools || []).map(row => ({ role: row.role, models: Array.isArray(row.models) ? row.models : [] })),
        profiles: (profiles || []).map(profile => ({
          id: profile.id,
          name: profile.name || '',
          description: profile.description || '',
          identity: profile.identity || '',
          instructions: profile.instructions || '',
          basePreset: profile.basePreset || 'default',
          models: Array.isArray(profile.models) ? profile.models : [],
          enabled: profile.enabled !== false,
        })),
        timeoutSeconds,
        fallbackToParent: !!fallbackToParent,
      })
    }

    function errorText(error) {
      if (!error) return ''
      if (typeof error === 'string') return error
      if (typeof error.message === 'string') return error.message
      try { return JSON.stringify(error) } catch (_) { return String(error) }
    }

    function flattenGroups(groups) {
      const list = []
      for (const group of groups || []) {
        if (!group || typeof group.id !== 'string' || !Array.isArray(group.models)) continue
        for (const model of group.models) {
          if (!model || typeof model.id !== 'string' || !model.id) continue
          list.push({ provider: group.id, model: model.id, value: routeValue({ provider: group.id, model: model.id }) })
        }
      }
      return list
    }

    function AddModelRow(props) {
      const { zh, groups, existing, disabled, onAdd } = props
      const [choice, setChoice] = useState('')
      const [manual, setManual] = useState('')
      const [problem, setProblem] = useState('')

      const options = useMemo(() => {
        const taken = new Set(existing || [])
        const out = []
        for (const group of groups || []) {
          if (!group || typeof group.id !== 'string' || !Array.isArray(group.models)) continue
          const models = []
          for (const model of group.models) {
            if (!model || typeof model.id !== 'string' || !model.id) continue
            const value = routeValue({ provider: group.id, model: model.id })
            if (taken.has(value)) continue
            models.push({ value, label: model.name && model.name !== model.id ? `${model.name} · ${value}` : value })
          }
          if (models.length) out.push({ id: group.id, label: group.name || group.id, models })
        }
        return out
      }, [groups, existing])

      const totalAvailable = options.reduce((sum, group) => sum + group.models.length, 0)

      const addManual = () => {
        const parsed = parseRoute(manual)
        if (!parsed) {
          setProblem(zh ? '格式应为 provider::model，例如 openai::gpt-4.1。' : 'Use provider::model, for example openai::gpt-4.1.')
          return
        }
        const value = routeValue(parsed)
        if ((existing || []).includes(value)) {
          setProblem(zh ? '这个候选已经在列表里了。' : 'That candidate is already in the list.')
          return
        }
        setProblem('')
        setManual('')
        onAdd(value)
      }

      return h('div', { className: 'smp-add' },
        h('span', { className: 'smp-add-label' }, zh ? '添加候选' : 'Add candidate'),
        h('select', {
          className: 'smp-select smp-add-select',
          'aria-label': zh ? '从模型目录选择候选' : 'Choose a candidate from the model catalog',
          value: choice,
          disabled: disabled || totalAvailable === 0,
          onChange: event => {
            const value = event.target.value
            setChoice('')
            if (value) onAdd(value)
          },
        },
          h('option', { value: '' }, totalAvailable === 0
            ? (zh ? '模型目录中没有更多可选模型' : 'No more models in the catalog')
            : (zh ? '从模型目录选择…' : 'Choose from catalog…')),
          options.map(group => h('optgroup', { key: group.id, label: group.label },
            group.models.map(model => h('option', { key: model.value, value: model.value }, model.label)),
          )),
        ),
        h('input', {
          className: 'smp-input smp-add-manual',
          type: 'text',
          value: manual,
          disabled,
          spellCheck: false,
          autoComplete: 'off',
          placeholder: zh ? '或手动输入 provider::model' : 'or type provider::model',
          'aria-label': zh ? '手动输入模型路由 provider::model' : 'Enter a custom provider::model route',
          onChange: event => { setManual(event.target.value); if (problem) setProblem('') },
          onKeyDown: event => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addManual()
            }
          },
        }),
        h('button', {
          type: 'button',
          className: 'smp-btn smp-add-btn',
          disabled: disabled || !manual.trim(),
          onClick: addManual,
        }, zh ? '添加' : 'Add'),
        problem ? h('p', { className: 'smp-problem', role: 'alert' }, problem) : null,
      )
    }

    function SettingsPage(props) {
      const client = props.client
      const [state, setState] = useState({
        phase: 'loading',
        error: '',
        ns: null,
        revision: undefined,
        pools: [],
        profiles: [],
        editing: null,
        timeout: '120',
        fallbackToParent: true,
        roles: [],
        groups: [],
        hostEnabled: false,
        hostAllowed: [],
        policyKnown: false,
        catalogAvailable: false,
        baseline: '',
        saving: false,
        savedAt: 0,
        notice: '',
      })
      const zh = isChinese(client)

      const load = useCallback(async () => {
        setState(prev => ({ ...prev, phase: 'loading', error: '', notice: '' }))
        try {
          const described = await client.remote.settings.describe()
          if (!described || !described.ok) {
            throw new Error(errorText(described && described.error) || (zh ? '读取设置失败' : 'Could not read settings'))
          }
          const describeValue = described.value || {}
          const namespaces = Array.isArray(describeValue.namespaces) ? describeValue.namespaces : []
          let found = namespaces.find(item => item && item.ns === PLUGIN_SECTION_ID)
          if (!found || !found.value || !Array.isArray(found.value.pools)) {
            found = namespaces.find(item => item && item.value && Array.isArray(item.value.pools) && typeof item.value.timeoutSeconds === 'number')
          }
          if (!found) {
            throw new Error(zh
              ? '没有找到子代理模型池的配置。请确认插件已启用；若刚更新插件，请稍后重试或重新加载页面。'
              : 'The subagent model pool configuration was not found. Confirm the plugin is enabled, then retry.')
          }
          const value = found.value || {}

          let groups = []
          let catalogAvailable = false
          try {
            if (client.remote.models && typeof client.remote.models.catalog === 'function') {
              const catalog = await client.remote.models.catalog()
              if (catalog && catalog.ok && catalog.value && Array.isArray(catalog.value.groups)) {
                groups = catalog.value.groups
                catalogAvailable = true
              }
            }
          } catch (_) {
            /* catalog is a convenience; manual route entry still works */
          }

          let presets = []
          try {
            if (client.remote.agentPresets && typeof client.remote.agentPresets.list === 'function') {
              const roster = await client.remote.agentPresets.list()
              if (roster && roster.ok && roster.value && Array.isArray(roster.value.presets)) presets = roster.value.presets
            }
          } catch (_) {
            /* fall through with only the default role */
          }

          const storedProfiles = Array.isArray(value.profiles)
            ? value.profiles.map(normalizeProfile).filter(Boolean)
            : []
          const roles = [{
            id: 'default',
            name: zh ? '默认角色' : 'Default',
            description: zh ? '未指定 role 时使用。配置这里即可让普通子代理按候选池选择模型。' : 'Used when no role is specified. Configure this pool to route ordinary subagent calls.',
            broken: '',
            builtin: true,
          }]
          const seen = new Set(['default'])
          for (const preset of presets) {
            if (!preset || typeof preset.id !== 'string' || !preset.id || seen.has(preset.id)) continue
            seen.add(preset.id)
            roles.push({
              id: preset.id,
              name: typeof preset.name === 'string' && preset.name ? preset.name : preset.id,
              description: typeof preset.description === 'string' ? preset.description : '',
              broken: preset.broken ? (typeof preset.broken === 'string' ? preset.broken : (zh ? '该预设当前加载失败' : 'This preset failed to load')) : '',
              builtin: true,
            })
          }
          const storedPools = Array.isArray(value.pools) ? value.pools : []
          for (const row of storedPools) {
            if (!row || typeof row.role !== 'string' || seen.has(row.role)) continue
            seen.add(row.role)
            roles.push({
              id: row.role,
              name: row.role,
              description: zh ? '配置中保留的角色：当前没有同名智能体预设。' : 'Configured role: no agent preset with this id is currently installed.',
              broken: '',
              builtin: false,
            })
          }
          for (const profile of storedProfiles) {
            if (seen.has(profile.id)) continue
            seen.add(profile.id)
            roles.push({
              id: profile.id,
              name: profile.name || profile.id,
              description: profile.description || '',
              broken: '',
              builtin: false,
            })
          }
          const pools = roles.map(role => {
            const existing = storedPools.find(row => row && row.role === role.id)
            return {
              role: role.id,
              models: existing && Array.isArray(existing.models) ? existing.models.filter(item => typeof item === 'string') : [],
            }
          })

          const timeoutSeconds = Number.isFinite(Number(value.timeoutSeconds)) ? Number(value.timeoutSeconds) : 120
          const timeout = String(Math.min(600, Math.max(5, timeoutSeconds)))
          const fallbackToParent = value.fallbackToParent !== false

          const policy = namespaces.find(item => item && item.ns === HOST_POLICY_NS)
          const hostEnabled = !!(policy && policy.value && policy.value.enabled)
          const hostAllowed = policy && policy.value && Array.isArray(policy.value.allowedModels) ? policy.value.allowedModels : []
          const policyKnown = !!policy
          const baseline = snapshot(pools, Number(timeout), fallbackToParent, storedProfiles)

          setState(prev => ({
            ...prev,
            phase: 'ready',
            error: '',
            ns: found.ns,
            revision: found.revision,
            pools,
            profiles: storedProfiles,
            editing: null,
            timeout,
            fallbackToParent,
            roles,
            groups,
            hostEnabled,
            hostAllowed,
            policyKnown,
            catalogAvailable,
            baseline,
            saving: false,
            notice: '',
            savedAt: 0,
          }))
        } catch (error) {
          setState(prev => ({ ...prev, phase: 'error', error: errorText(error), saving: false }))
        }
      }, [zh])

      useEffect(() => { load() }, [load])

      useEffect(() => {
        if (!state.savedAt) return undefined
        const timer = setTimeout(() => setState(prev => ({ ...prev, notice: '' })), 5000)
        return () => clearTimeout(timer)
      }, [state.savedAt])

      const timeoutNumber = Number(state.timeout)
      const timeoutInvalid = !Number.isInteger(timeoutNumber) || timeoutNumber < 5 || timeoutNumber > 600
      const dirty = state.phase === 'ready' && snapshot(state.pools, timeoutNumber, state.fallbackToParent, state.profiles) !== state.baseline

      const allowedSet = useMemo(() => new Set((state.hostAllowed || []).map(routeValue)), [state.hostAllowed])
      const catalogSet = useMemo(() => {
        const set = new Set()
        for (const item of flattenGroups(state.groups)) set.add(item.value)
        return set
      }, [state.groups])

      const updatePools = useCallback(updater => {
        setState(prev => ({
          ...prev,
          notice: '',
          error: '',
          pools: updater(prev.pools),
        }))
      }, [])

      const addCandidate = useCallback((roleId, value) => {
        updatePools(pools => pools.map(row => {
          if (row.role !== roleId || row.models.includes(value)) return row
          return { role: roleId, models: [...row.models, value] }
        }))
      }, [updatePools])

      const removeCandidate = useCallback((roleId, index) => {
        updatePools(pools => pools.map(row => row.role === roleId
          ? { role: roleId, models: row.models.filter((_, i) => i !== index) }
          : row))
      }, [updatePools])

      const moveCandidate = useCallback((roleId, index, delta) => {
        updatePools(pools => pools.map(row => {
          if (row.role !== roleId) return row
          const target = index + delta
          if (target < 0 || target >= row.models.length) return row
          const models = row.models.slice()
          const temp = models[index]
          models[index] = models[target]
          models[target] = temp
          return { role: roleId, models }
        }))
      }, [updatePools])

      const startNew = () => {
        setState(prev => ({
          ...prev,
          notice: '',
          error: '',
          editing: {
            mode: 'new',
            originalId: '',
            isDefault: false,
            error: '',
            draft: {
              id: '',
              name: '',
              description: '',
              identity: '',
              instructions: '',
              basePreset: 'default',
              models: [],
              enabled: true,
            },
          },
        }))
      }

      const startEdit = roleId => {
        setState(prev => {
          const existing = prev.profiles.find(profile => profile.id === roleId)
          const role = prev.roles.find(item => item.id === roleId)
          const row = prev.pools.find(item => item.role === roleId)
          const models = existing && existing.models.length ? existing.models.slice() : (row && Array.isArray(row.models) ? row.models.slice() : [])
          const draft = existing
            ? { ...existing, models }
            : {
                id: roleId,
                name: role ? role.name : roleId,
                description: role ? role.description : '',
                identity: '',
                instructions: '',
                basePreset: roleId === 'default' ? 'default' : roleId,
                models,
                enabled: true,
              }
          return {
            ...prev,
            notice: '',
            error: '',
            editing: {
              mode: 'edit',
              originalId: roleId,
              isDefault: roleId === 'default',
              error: '',
              draft,
            },
          }
        })
      }

      const updateDraft = patch => {
        setState(prev => prev.editing
          ? { ...prev, editing: { ...prev.editing, error: '', draft: { ...prev.editing.draft, ...patch } } }
          : prev)
      }

      const updateDraftModels = updater => {
        setState(prev => prev.editing
          ? {
              ...prev,
              editing: {
                ...prev.editing,
                error: '',
                draft: { ...prev.editing.draft, models: updater(prev.editing.draft.models || []) },
              },
            }
          : prev)
      }

      const commitEdit = () => {
        setState(prev => {
          const editing = prev.editing
          if (!editing) return prev
          const draft = editing.draft
          const id = String(draft.id || '').trim()
          const fail = message => ({ ...prev, editing: { ...editing, error: message } })
          if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
            return fail(zh ? '角色 ID 只能用小写字母、数字和连字符，并以字母或数字开头。' : 'Role id must use lowercase letters, digits and hyphens, starting with a letter or digit.')
          }
          if (editing.mode === 'new' && id === 'default') {
            return fail(zh ? 'default 已存在，请直接编辑它。' : '"default" already exists — edit it instead.')
          }
          if (editing.mode === 'new' && (prev.profiles.some(profile => profile.id === id) || prev.roles.some(role => role.id === id))) {
            return fail(zh ? `角色 ID “${id}” 已存在，请直接编辑它。` : `Role id "${id}" already exists — edit it instead.`)
          }
          const basePreset = String(draft.basePreset || 'default').trim() || 'default'
          const baseRole = prev.roles.find(role => role.id === basePreset)
          if (basePreset !== 'default' && (!baseRole || baseRole.broken)) {
            return fail(zh ? `基础预设 “${basePreset}” 当前不可用。` : `Base preset "${basePreset}" is unavailable.`)
          }
          const models = []
          for (const value of draft.models || []) {
            if (typeof value === 'string' && value && !models.includes(value)) models.push(value)
          }
          const profile = normalizeProfile({
            ...draft,
            id,
            name: String(draft.name || '').trim(),
            description: String(draft.description || '').trim(),
            identity: String(draft.identity || '').trim(),
            instructions: String(draft.instructions || ''),
            basePreset,
            models,
            enabled: draft.enabled !== false,
          })
          if (!profile) return fail(zh ? '无法保存该角色。' : 'This profile could not be saved.')
          const exists = prev.profiles.some(item => item.id === editing.originalId)
          const profiles = exists
            ? prev.profiles.map(item => item.id === editing.originalId ? profile : item)
            : [...prev.profiles, profile]
          const pools = prev.pools.some(row => row.role === id)
            ? prev.pools.map(row => row.role === id ? { role: id, models } : row)
            : [...prev.pools, { role: id, models }]
          const roleInfo = {
            id,
            name: profile.name || id,
            description: profile.description,
            broken: '',
            builtin: editing.mode === 'edit' && prev.roles.some(role => role.id === id && role.builtin),
          }
          const roles = prev.roles.some(role => role.id === id)
            ? prev.roles.map(role => role.id === id ? { ...role, name: roleInfo.name, description: roleInfo.description } : role)
            : [...prev.roles, roleInfo]
          return {
            ...prev,
            profiles,
            pools,
            roles,
            editing: null,
            notice: '',
            error: '',
          }
        })
      }

      const cancelEdit = () => setState(prev => ({ ...prev, editing: null }))

      const removeProfile = roleId => {
        setState(prev => {
          const removed = prev.profiles.find(profile => profile.id === roleId)
          if (!removed) return prev
          const profiles = prev.profiles.filter(profile => profile.id !== roleId)
          const builtin = prev.roles.some(role => role.id === roleId && role.builtin)
          const roles = builtin ? prev.roles : prev.roles.filter(role => role.id !== roleId)
          const pools = builtin ? prev.pools : prev.pools.filter(row => row.role !== roleId)
          return { ...prev, profiles, roles, pools, editing: prev.editing && prev.editing.originalId === roleId ? null : prev.editing, notice: '', error: '' }
        })
      }

      const save = useCallback(async () => {
        if (state.saving || state.phase !== 'ready') return
        if (timeoutInvalid) {
          setState(prev => ({ ...prev, error: zh ? '超时必须是 5 到 600 之间的整数秒。' : 'Timeout must be a whole number of seconds between 5 and 600.' }))
          return
        }
        setState(prev => ({ ...prev, saving: true, error: '', notice: '' }))
        try {
          const patch = {
            pools: state.pools.map(row => ({ role: row.role, models: row.models.slice() })),
            profiles: state.profiles.map(profile => normalizeProfile(profile)).filter(Boolean),
            timeoutSeconds: timeoutNumber,
            fallbackToParent: !!state.fallbackToParent,
          }
          const response = await client.remote.settings.update(state.ns, patch, state.revision)
          if (!response || !response.ok) {
            throw new Error(errorText(response && response.error) || (zh ? '保存失败' : 'Save failed'))
          }
          const savedValue = response.value && response.value.value && typeof response.value.value === 'object' ? response.value.value : null
          const nextPools = savedValue && Array.isArray(savedValue.pools) ? savedValue.pools : patch.pools
          const nextTimeout = String(Number.isFinite(Number(savedValue && savedValue.timeoutSeconds)) ? Number(savedValue.timeoutSeconds) : timeoutNumber)
          const nextFallback = typeof (savedValue && savedValue.fallbackToParent) === 'boolean' ? savedValue.fallbackToParent : patch.fallbackToParent
          const nextProfiles = savedValue && Array.isArray(savedValue.profiles)
            ? savedValue.profiles.map(normalizeProfile).filter(Boolean)
            : patch.profiles
          const nextBaseline = snapshot(nextPools, Number(nextTimeout), nextFallback, nextProfiles)
          setState(prev => ({
            ...prev,
            saving: false,
            error: '',
            notice: zh ? '已保存，下一次子代理调用起生效。' : 'Saved. Applies to the next subagent call.',
            revision: response.value && typeof response.value.revision === 'number' ? response.value.revision : prev.revision,
            pools: prev.pools.map(row => {
              const saved = nextPools.find(item => item && item.role === row.role)
              return saved && Array.isArray(saved.models) ? { role: row.role, models: saved.models.filter(item => typeof item === 'string') } : row
            }),
            profiles: nextProfiles,
            timeout: nextTimeout,
            fallbackToParent: nextFallback,
            baseline: nextBaseline,
            savedAt: Date.now(),
          }))
        } catch (error) {
          setState(prev => ({ ...prev, saving: false, error: errorText(error) || (zh ? '保存失败' : 'Save failed') }))
        }
      }, [state, timeoutInvalid, timeoutNumber, zh])

      async function discard() {
        if (state.saving) return
        await load()
      }

      if (state.phase === 'loading') {
        return h('div', { className: 'smp-root' },
          h('style', null, CSS),
          h('div', { className: 'smp-loading', role: 'status' }, zh ? '正在载入模型池…' : 'Loading model pool…'),
        )
      }

      if (state.phase === 'error') {
        return h('div', { className: 'smp-root' },
          h('style', null, CSS),
          h('div', { className: 'smp-head' },
            h('h2', { className: 'smp-title' }, zh ? '子代理模型池' : 'Subagent Model Pool'),
          ),
          h('div', { className: 'smp-banner smp-banner-error', role: 'alert' },
            h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
            h('span', null, state.error || (zh ? '载入失败' : 'Failed to load')),
          ),
          h('div', null,
            h('button', { type: 'button', className: 'smp-btn', onClick: load }, zh ? '重试' : 'Retry'),
          ),
        )
      }

      const saveDisabled = state.saving || !dirty || timeoutInvalid
      const status = state.saving
        ? (zh ? '保存中…' : 'Saving…')
        : state.error
          ? (zh ? '有错误，未保存' : 'Error — not saved')
          : state.notice
            ? state.notice
            : dirty
              ? (zh ? '有未保存的更改' : 'Unsaved changes')
              : (zh ? '已同步' : 'Up to date')
      const statusClass = state.error
        ? 'smp-status smp-status-dirty'
        : state.notice
          ? 'smp-status smp-status-saved'
          : dirty
            ? 'smp-status smp-status-dirty'
            : 'smp-status'

      return h('div', { className: 'smp-root' },
        h('style', null, CSS),
        h('div', { className: 'smp-head' },
          h('div', { className: 'smp-head-row' },
            h('h2', { className: 'smp-title' }, zh ? '子代理模型池' : 'Subagent Model Pool'),
            h('div', { className: 'smp-head-actions' },
              h('button', {
                type: 'button', className: 'smp-btn smp-btn-primary', disabled: state.saving,
                onClick: startNew,
              }, zh ? '＋ 新建子代理' : '＋ New subagent'),
            ),
          ),
          h('p', { className: 'smp-sub' }, zh
            ? '新建或编辑子代理，为它设定身份、职责说明和候选模型。模型报错、超时或无法启动时会按顺序尝试下一个。自定义角色保存后，让主代理用 role 调用即可。'
            : 'Create or edit subagents with an identity, instructions and an ordered model pool. If a model errors, times out, or cannot start, the next candidate is tried automatically. After saving, ask the main agent to call a role by its id.'),
        ),

        state.error ? h('div', { className: 'smp-banner smp-banner-error', role: 'alert' },
          h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
          h('span', null, state.error),
        ) : null,

        !state.policyKnown
          ? h('div', { className: 'smp-banner smp-banner-info' },
            h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
            h('span', null, zh
              ? '未能读取宿主“子代理模型选择”设置，将在运行时由宿主校验候选路由。'
              : 'The host subagent model-selection setting could not be read here; routes will still be checked by the host at runtime.'),
          )
          : !state.hostEnabled
            ? h('div', { className: 'smp-banner smp-banner-warn' },
              h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
              h('span', null, zh
                ? '宿主当前未启用“子代理模型选择”：除与父代理当前模型相同的候选外，显式候选会被跳过；最后的父模型继承回退仍可使用。请到 设置 → 插件 → 子智能体（或“子智能体模型选择”）开启并勾选允许的模型。'
                : 'Host model selection for subagents is currently disabled. Explicit candidates other than the parent’s current route are skipped; the final inherit-parent fallback still works. Enable it and allow models under Settings → Plugins → Subagents (or “Subagent model selection”).'),
            )
            : h('div', { className: 'smp-banner smp-banner-info' },
              h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
              h('span', null, zh
                ? `宿主已启用模型路由，当前允许 ${state.hostAllowed.length} 个模型；只有允许列表中的候选会被尝试。`
                : `Host model routing is enabled with ${state.hostAllowed.length} allowed model(s); only candidates on that list are attempted.`),
            ),

        state.roles.map(role => {
          const row = state.pools.find(item => item.role === role.id) || { role: role.id, models: [] }
          const models = row.models || []
          const profile = state.profiles.find(item => item.id === role.id)
          return h('section', { key: role.id, className: 'smp-card', 'aria-label': role.name },
            h('div', { className: 'smp-role-head' },
              h('div', { className: 'smp-role-main' },
                h('h3', { className: 'smp-role-title' },
                  role.name,
                  h('code', { className: 'smp-role-id' }, role.id),
                  profile ? h('span', { className: 'smp-badge smp-badge-custom' }, zh ? '自定义' : 'Custom') : null,
                  profile && profile.enabled === false ? h('span', { className: 'smp-badge' }, zh ? '已停用' : 'Disabled') : null,
                ),
                role.description ? h('p', { className: 'smp-role-desc' }, role.description) : null,
                profile && profile.identity ? h('p', { className: 'smp-identity' }, h('b', null, zh ? '身份' : 'Identity'), profile.identity) : null,
                profile && profile.instructions ? h('p', { className: 'smp-help' }, zh
                  ? `已设定 ${profile.instructions.trim().split(/\r?\n/).length} 行自定义职责说明，调用该角色时随任务一起发送。`
                  : `${profile.instructions.trim().split(/\r?\n/).length} line(s) of custom instructions are sent with each call to this role.`) : null,
              ),
              h('div', { className: 'smp-role-actions' },
                h('span', { className: 'smp-count' }, models.length
                  ? (zh ? `${models.length} 个候选` : `${models.length} candidate${models.length === 1 ? '' : 's'}`)
                  : (zh ? '未配置' : 'Not configured')),
                h('button', {
                  type: 'button', className: 'smp-btn', disabled: state.saving,
                  onClick: () => startEdit(role.id),
                }, zh ? '编辑' : 'Edit'),
                profile ? h('button', {
                  type: 'button', className: 'smp-btn smp-btn-danger', disabled: state.saving,
                  title: zh ? '移除自定义配置，不改动宿主预设' : 'Remove custom configuration without touching host presets',
                  onClick: () => removeProfile(role.id),
                }, zh ? '删除自定义' : 'Remove custom') : null,
              ),
            ),
            role.broken ? h('p', { className: 'smp-role-broken' }, zh ? `预设不可用：${role.broken}` : `Preset unavailable: ${role.broken}`) : null,
            models.length === 0
              ? h('p', { className: 'smp-empty' }, zh
                ? (state.fallbackToParent
                  ? '还没有候选模型。调用时会直接使用父代理当前模型。从下方添加第一个候选。'
                  : '还没有候选模型。调用时会使用父代理当前模型。从下方添加第一个候选。')
                : 'No candidates yet. Calls will use the parent agent’s current model. Add the first candidate below.')
              : h('ol', { className: 'smp-list' },
                models.map((raw, index) => {
                  const parsed = parseRoute(raw)
                  const normalized = parsed ? routeValue(parsed) : ''
                  const unavailable = !parsed
                  const outsideAllowed = !unavailable && state.hostEnabled && !allowedSet.has(normalized)
                  const outsideCatalog = !unavailable && state.catalogAvailable && !catalogSet.has(normalized)
                  return h('li', { key: `${index}:${raw}`, className: 'smp-item' },
                    h('span', { className: 'smp-order', 'aria-hidden': true }, index + 1),
                    h('span', { className: 'smp-route' }, raw),
                    unavailable ? h('span', { className: 'smp-tag-warn' }, zh ? '格式无效' : 'Invalid route') : null,
                    outsideAllowed ? h('span', { className: 'smp-tag-warn' }, zh ? '宿主未允许' : 'Not allowed by host') : null,
                    outsideCatalog ? h('span', { className: 'smp-tag-warn' }, zh ? '不在目录中' : 'Not in catalog') : null,
                    h('span', { className: 'smp-actions' },
                      h('button', {
                        type: 'button', className: 'smp-btn smp-btn-icon', disabled: state.saving || index === 0,
                        title: zh ? '上移' : 'Move up', 'aria-label': zh ? `将 ${raw} 上移` : `Move ${raw} up`,
                        onClick: () => moveCandidate(role.id, index, -1),
                      }, '↑'),
                      h('button', {
                        type: 'button', className: 'smp-btn smp-btn-icon', disabled: state.saving || index === models.length - 1,
                        title: zh ? '下移' : 'Move down', 'aria-label': zh ? `将 ${raw} 下移` : `Move ${raw} down`,
                        onClick: () => moveCandidate(role.id, index, 1),
                      }, '↓'),
                      h('button', {
                        type: 'button', className: 'smp-btn smp-btn-remove', disabled: state.saving,
                        'aria-label': zh ? `移除候选 ${raw}` : `Remove candidate ${raw}`,
                        onClick: () => removeCandidate(role.id, index),
                      }, zh ? '移除' : 'Remove'),
                    ),
                  )
                }),
              ),
            h(AddModelRow, {
              zh,
              groups: state.groups,
              existing: models,
              disabled: state.saving,
              onAdd: value => addCandidate(role.id, value),
            }),
          )
        }),

        state.editing ? (() => {
          const editing = state.editing
          const draft = editing.draft
          const models = draft.models || []
          const baseOptions = [
            { id: 'default', label: zh ? '默认角色（不套用宿主预设）' : 'Default (no host preset)' },
            ...state.roles.filter(role => role.builtin && role.id !== 'default' && !role.broken).map(role => ({ id: role.id, label: `${role.name} (${role.id})` })),
          ]
          if (!baseOptions.some(option => option.id === draft.basePreset)) {
            baseOptions.push({ id: draft.basePreset, label: draft.basePreset })
          }
          const setDraftModels = updater => updateDraftModels(updater)
          return h('section', { className: 'smp-card smp-editor', 'aria-label': zh ? '子代理设定' : 'Subagent profile' },
            h('div', { className: 'smp-role-head' },
              h('div', { className: 'smp-role-main' },
                h('h3', { className: 'smp-role-title' }, editing.mode === 'new'
                  ? (zh ? '新建子代理' : 'New subagent')
                  : (zh ? `编辑子代理：${draft.name || draft.id}` : `Edit subagent: ${draft.name || draft.id}`)),
                h('p', { className: 'smp-role-desc' }, zh
                  ? '身份和职责说明会随任务发送给子代理；基础预设决定它继承哪些工具能力。保存前可以反复调整。'
                  : 'Identity and instructions are sent with each task; the base preset decides which tool capabilities it inherits. You can adjust everything before saving.'),
              ),
              h('span', { className: 'smp-badge smp-badge-custom' }, editing.mode === 'new' ? (zh ? '草稿' : 'Draft') : (zh ? '编辑中' : 'Editing')),
            ),
            editing.error ? h('div', { className: 'smp-banner smp-banner-error', role: 'alert' },
              h('span', { className: 'smp-banner-dot', 'aria-hidden': true }),
              h('span', null, editing.error),
            ) : null,
            h('div', { className: 'smp-form-grid' },
              h('label', { className: 'smp-field' },
                h('span', { className: 'smp-label' }, '角色 ID', h('small', null, zh ? '调用时传给 role' : 'Passed as role')),
                h('input', {
                  className: 'smp-input', value: draft.id, disabled: editing.mode === 'edit', placeholder: 'tech-advisor',
                  spellCheck: false, autoComplete: 'off',
                  onChange: event => updateDraft({ id: event.target.value }),
                }),
                h('span', { className: 'smp-help' }, zh ? '小写字母、数字和连字符，例如 tech-advisor。' : 'Lowercase letters, digits and hyphens, e.g. tech-advisor.'),
              ),
              h('label', { className: 'smp-field' },
                h('span', { className: 'smp-label' }, zh ? '显示名称' : 'Display name'),
                h('input', {
                  className: 'smp-input', value: draft.name, placeholder: zh ? '技术顾问' : 'Technical advisor',
                  onChange: event => updateDraft({ name: event.target.value }),
                }),
              ),
              h('label', { className: 'smp-field smp-field-full' },
                h('span', { className: 'smp-label' }, zh ? '一句话描述' : 'Short description'),
                h('input', {
                  className: 'smp-input', value: draft.description, placeholder: zh ? '评估方案的技术可行性、风险与取舍。' : 'Reviews technical feasibility, risks and trade-offs.',
                  onChange: event => updateDraft({ description: event.target.value }),
                }),
              ),
              h('label', { className: 'smp-field' },
                h('span', { className: 'smp-label' }, zh ? '身份 / 角色' : 'Identity / role'),
                h('input', {
                  className: 'smp-input', value: draft.identity, placeholder: zh ? '技术顾问' : 'Technical advisor',
                  onChange: event => updateDraft({ identity: event.target.value }),
                }),
              ),
              h('label', { className: 'smp-field' },
                h('span', { className: 'smp-label' }, zh ? '基础预设' : 'Base preset'),
                h('select', {
                  className: 'smp-input smp-select', value: draft.basePreset, disabled: editing.mode === 'edit',
                  onChange: event => updateDraft({ basePreset: event.target.value }),
                }, baseOptions.map(option => h('option', { key: option.id, value: option.id }, option.label))),
                h('span', { className: 'smp-help' }, zh ? '只决定工具能力，不会改动宿主预设。' : 'Only selects inherited capabilities; host presets are never modified.'),
              ),
              h('label', { className: 'smp-field smp-field-full' },
                h('span', { className: 'smp-label' }, zh ? '自定义职责说明' : 'Custom instructions'),
                h('textarea', {
                  className: 'smp-textarea', rows: 4, value: draft.instructions,
                  placeholder: zh
                    ? '例如：你是技术顾问，优先评估架构、风险与可维护性；给出可执行的建议，不确定时先说明假设。'
                    : 'For example: You are a technical advisor. Prioritise architecture, risks and maintainability, and give actionable advice. State your assumptions when unsure.',
                  onChange: event => updateDraft({ instructions: event.target.value }),
                }),
                h('span', { className: 'smp-help' }, zh
                  ? '这段文字会作为子代理的长期角色约束，随每次任务发送；不是系统提示词，也不会改写宿主预设。'
                  : 'This text is sent with every task as a persistent role constraint; it is not a system prompt and does not rewrite host presets.'),
              ),
            ),
            h('label', { className: 'smp-check-label' },
              h('input', {
                type: 'checkbox', checked: draft.enabled !== false,
                onChange: event => updateDraft({ enabled: event.target.checked }),
              }),
              zh ? '启用这个角色（停用后调用会明确报错）' : 'Enable this role (disabled roles return an explicit error)',
            ),
            h('div', { className: 'smp-profile-models' },
              h('span', { className: 'smp-profile-models-title' }, zh ? '这个角色的候选模型' : 'Candidate models for this role'),
              models.length === 0
                ? h('p', { className: 'smp-empty' }, zh
                  ? '还没有候选模型。保存后调用该角色会直接使用父代理当前模型；也可以现在添加。'
                  : 'No candidates yet. Calls to this role will use the parent model; you can add candidates now.')
                : h('ol', { className: 'smp-list' },
                  models.map((raw, index) => {
                    const parsed = parseRoute(raw)
                    const normalized = parsed ? routeValue(parsed) : ''
                    const unavailable = !parsed
                    const outsideAllowed = !unavailable && state.hostEnabled && !allowedSet.has(normalized)
                    const outsideCatalog = !unavailable && state.catalogAvailable && !catalogSet.has(normalized)
                    return h('li', { key: `${index}:${raw}`, className: 'smp-item' },
                      h('span', { className: 'smp-order', 'aria-hidden': true }, index + 1),
                      h('span', { className: 'smp-route' }, raw),
                      unavailable ? h('span', { className: 'smp-tag-warn' }, zh ? '格式无效' : 'Invalid route') : null,
                      outsideAllowed ? h('span', { className: 'smp-tag-warn' }, zh ? '宿主未允许' : 'Not allowed by host') : null,
                      outsideCatalog ? h('span', { className: 'smp-tag-warn' }, zh ? '不在目录中' : 'Not in catalog') : null,
                      h('span', { className: 'smp-actions' },
                        h('button', {
                          type: 'button', className: 'smp-btn smp-btn-icon', disabled: index === 0,
                          title: zh ? '上移' : 'Move up', 'aria-label': zh ? `将 ${raw} 上移` : `Move ${raw} up`,
                          onClick: () => setDraftModels(list => {
                            const target = index - 1
                            if (target < 0) return list
                            const next = list.slice()
                            const temp = next[index]
                            next[index] = next[target]
                            next[target] = temp
                            return next
                          }),
                        }, '↑'),
                        h('button', {
                          type: 'button', className: 'smp-btn smp-btn-icon', disabled: index === models.length - 1,
                          title: zh ? '下移' : 'Move down', 'aria-label': zh ? `将 ${raw} 下移` : `Move ${raw} down`,
                          onClick: () => setDraftModels(list => {
                            const target = index + 1
                            if (target >= list.length) return list
                            const next = list.slice()
                            const temp = next[index]
                            next[index] = next[target]
                            next[target] = temp
                            return next
                          }),
                        }, '↓'),
                        h('button', {
                          type: 'button', className: 'smp-btn smp-btn-remove',
                          'aria-label': zh ? `移除候选 ${raw}` : `Remove candidate ${raw}`,
                          onClick: () => setDraftModels(list => list.filter((_, i) => i !== index)),
                        }, zh ? '移除' : 'Remove'),
                      ),
                    )
                  }),
                ),
              h(AddModelRow, {
                zh,
                groups: state.groups,
                existing: models,
                disabled: state.saving,
                onAdd: value => setDraftModels(list => list.includes(value) ? list : [...list, value]),
              }),
            ),
            h('div', { className: 'smp-editor-actions' },
              h('button', { type: 'button', className: 'smp-btn', disabled: state.saving, onClick: cancelEdit }, zh ? '取消' : 'Cancel'),
              h('button', { type: 'button', className: 'smp-btn smp-btn-primary', disabled: state.saving, onClick: commitEdit },
                editing.mode === 'new' ? (zh ? '加入列表' : 'Add to list') : (zh ? '应用修改' : 'Apply changes')),
            ),
          )
        })() : null,

        h('section', { className: 'smp-card', 'aria-label': zh ? '运行设置' : 'Run settings' },
          h('div', { className: 'smp-settings' },
            h('div', { className: 'smp-row' },
              h('div', { className: 'smp-row-text' },
                h('span', { className: 'smp-row-title' }, zh ? '单次尝试超时' : 'Per-attempt timeout'),
                h('span', { className: 'smp-row-desc' }, zh
                  ? '一个候选超过这个时间没有完成就终止它，并切换到下一个。范围 5–600 秒。'
                  : 'A candidate running longer than this is stopped and the next one is tried. Range 5–600 seconds.'),
              ),
              h('label', { className: 'smp-number-wrap' },
                h('input', {
                  className: 'smp-input smp-number',
                  type: 'number', min: 5, max: 600, step: 1,
                  value: state.timeout,
                  disabled: state.saving,
                  'aria-label': zh ? '单次尝试超时秒数' : 'Per-attempt timeout in seconds',
                  'aria-invalid': timeoutInvalid ? 'true' : undefined,
                  onChange: event => setState(prev => ({ ...prev, notice: '', error: '', timeout: event.target.value })),
                }),
                zh ? '秒' : 's',
              ),
            ),
            timeoutInvalid ? h('p', { className: 'smp-problem', role: 'alert' }, zh
              ? '请输入 5 到 600 之间的整数秒。'
              : 'Enter a whole number of seconds between 5 and 600.') : null,
            h('div', { className: 'smp-row' },
              h('div', { className: 'smp-row-text' },
                h('span', { className: 'smp-row-title' }, zh ? '候选耗尽后回退到父代理模型' : 'Fall back to the parent model when candidates run out'),
                h('span', { className: 'smp-row-desc' }, zh
                  ? '所有候选都失败（或没有可用候选）时，用父代理当前的模型再试一次。这个回退不写入候选历史。'
                  : 'If every candidate fails (or none is usable), try once more with the parent agent’s current model. This fallback is not added to pool history.'),
              ),
              h('label', { className: 'smp-check-label' },
                h('input', {
                  className: 'smp-check', type: 'checkbox',
                  checked: state.fallbackToParent,
                  disabled: state.saving,
                  onChange: event => setState(prev => ({ ...prev, notice: '', error: '', fallbackToParent: event.target.checked })),
                }),
                h('span', null, zh ? '启用' : 'Enabled'),
              ),
            ),
          ),
        ),

        h('div', { className: 'smp-footer' },
          h('span', { className: statusClass, role: 'status' },
            h('span', { className: 'smp-status-dot', 'aria-hidden': true }),
            status,
          ),
          h('div', { className: 'smp-footer-actions' },
            h('button', {
              type: 'button', className: 'smp-btn',
              disabled: state.saving,
              onClick: discard,
            }, zh ? '放弃更改' : 'Discard changes'),
            h('button', {
              type: 'button', className: 'smp-btn smp-btn-primary',
              disabled: saveDisabled,
              onClick: save,
            }, state.saving ? (zh ? '保存中…' : 'Saving…') : (zh ? '保存设置' : 'Save settings')),
          ),
        ),
      )
    }

    class SettingsErrorBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error, info) {
        try { console.error('[subagent-model-pool] settings render failed', error, info) } catch (_) {}
      }
      render() {
        if (this.state.error) {
          const error = this.state.error
          return h('pre', {
            role: 'alert',
            style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', padding: 12, fontSize: 12, lineHeight: 1.5 },
          }, String(error && (error.stack || error.message) || error))
        }
        return this.props.children
      }
    }

    function SafeSettingsPage(props) {
      return h(SettingsErrorBoundary, null, h(SettingsPage, { client: props.client }))
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote:settings', 'remote:models', 'remote:agentPresets'],
      apply(client) {
        const label = () => isChinese(client) ? '子代理模型池' : 'Subagent Model Pool'
        client.slots.inject('settings.section', () => client.slots.register({
          name: 'settings.section',
          id: PLUGIN_SECTION_ID,
          order: 56,
          label,
        }, function SettingsSection() {
          return h(SafeSettingsPage, { client })
        }))
      },
    }
  },
});
