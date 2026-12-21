

import React, { useEffect, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowUpRight, BrainCircuit,
  CalendarDays, Check, CheckCircle2, ChevronRight, CircleHelp,
  Clock3, Command, Flame, LayoutDashboard, ListTodo, Plus,
  RefreshCw, Route, Sparkles, Target, Timer, Trash2, Zap
} from 'lucide-react'

import api from './services/api'
import Auth from './Auth'
import { supabase } from './supabase'

const nav = [
  ['Overview', LayoutDashboard],
  ['My Tasks', ListTodo],
  ['Daily Schedule', CalendarDays],
  ['Focus Timer', Timer],
  ['Daily Review', Activity]
]

const sample = [
  {
    id: 's1',
    title: 'Review Data Science notes',
    priority: 'high',
    duration_minutes: 60,
    status: 'pending'
  },
  {
    id: 's2',
    title: 'Build Routino project UI',
    priority: 'high',
    duration_minutes: 90,
    status: 'pending'
  },
  {
    id: 's3',
    title: 'Practice Python problems',
    priority: 'medium',
    duration_minutes: 45,
    status: 'pending'
  }
]

const fmt = n =>
  `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

export default function App() {
  const [page, setPage] = useState('Overview')

  // Authentication states
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [tasks, setTasks] = useState([])
  const [blocks, setBlocks] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [timer, setTimer] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  const [newTitle, setNewTitle] = useState('')
  const [newDuration, setNewDuration] = useState(30)
  const [newPriority, setNewPriority] = useState('medium')

  // Check Supabase login session
  useEffect(() => {
    let mounted = true

    async function checkSession() {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (!mounted) return

        if (error) {
          console.error('Session error:', error.message)
        }

        setSession(data?.session ?? null)
      } catch (error) {
        console.error('Authentication error:', error)
      } finally {
        if (mounted) {
          setAuthLoading(false)
        }
      }
    }

    checkSession()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setAuthLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  // Load tasks only after login
  async function load() {
    try {
      const [t, b] = await Promise.all([
        api.get('/tasks'),
        api.get('/schedules/today')
      ])

      setTasks(t.data)
      setBlocks(b.data)
    } catch (error) {
      console.error('Loading error:', error)
      setTasks(sample)
      setNotice('Backend is not connected. Showing demo tasks until the API starts.')
    }
  }

  useEffect(() => {
    if (session) {
      load()
    } else {
      setTasks([])
      setBlocks([])
    }
  }, [session])

  // Focus timer
  useEffect(() => {
    if (!running) return

    const id = setInterval(() => {
      setTimer(v => Math.max(0, v - 1))
    }, 1000)

    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    if (timer === 0) setRunning(false)
  }, [timer])

  const completed = tasks.filter(
    t => t.status === 'completed'
  ).length

  const progress = tasks.length
    ? Math.round(completed / tasks.length * 100)
    : 0

  // Add task
  async function addTask(e) {
    e.preventDefault()

    if (!newTitle.trim()) return

    try {
      const { data } = await api.post('/tasks', {
        title: newTitle.trim(),
        duration_minutes: Number(newDuration),
        priority: newPriority,
        energy_required: 'medium'
      })

      setTasks(old => [data, ...old])
      setNewTitle('')
      setNewPriority('medium')
      setNewDuration(30)
      setNotice('Task added successfully.')
    } catch (error) {
      console.error(error)
      setNotice('Could not add task. Check the backend and try again.')
    }
  }

  // AI task capture
  async function capture() {
    if (!input.trim()) return

    setLoading(true)
    setNotice('')

    try {
      const parsed = await api.post('/tasks/parse', {
        text: input
      })

      for (const task of parsed.data.tasks || []) {
        const { data } = await api.post('/tasks', {
          title: task.title,
          duration_minutes: task.duration_minutes || 30,
          priority: task.priority || 'medium',
          energy_required: task.energy_required || 'medium'
        })

        setTasks(old => [data, ...old])
      }

      setInput('')

      setNotice(
        `Captured ${parsed.data.tasks?.length || 0} task(s) using ${parsed.data.source}.`
      )
    } catch (error) {
      console.error(error)
      setNotice('AI capture failed. Check your backend and API configuration.')
    } finally {
      setLoading(false)
    }
  }

  // Generate schedule
  async function generate() {
    setLoading(true)

    try {
      const { data } = await api.post('/schedules/generate')

      setBlocks(data.blocks || [])
      setPage('Daily Schedule')
      setNotice('Your schedule has been generated.')
    } catch (error) {
      console.error(error)
      setNotice('Schedule generation failed. Check the backend.')
    } finally {
      setLoading(false)
    }
  }

  // Re-plan schedule
  async function replan() {
    setLoading(true)

    const now = new Date()

    const current =
      `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

    try {
      const { data } = await api.post('/schedules/replan', {
        reason: 'User requested re-plan',
        current_time: current
      })

      setBlocks(data.blocks || [])
      setPage('Daily Schedule')
      setNotice('Your remaining day has been replanned.')
    } catch (error) {
      console.error(error)
      setNotice('Re-planning failed. Check the backend.')
    } finally {
      setLoading(false)
    }
  }

  // Complete task
  async function completeTask(task) {
    try {
      const { data } = await api.patch(`/tasks/${task.id}`, {
        status: 'completed'
      })

      setTasks(old =>
        old.map(t => t.id === task.id ? data : t)
      )
    } catch (error) {
      console.error(error)
      setNotice('Could not update task. Please try again.')
    }
  }

  // Delete task
  async function removeTask(task) {
    try {
      await api.delete(`/tasks/${task.id}`)

      setTasks(old =>
        old.filter(t => t.id !== task.id)
      )

      setNotice('Task deleted successfully.')
    } catch (error) {
      console.error(error)
      setNotice('Could not delete task. Please try again.')
    }
  }

  // Logout
  async function handleLogout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setNotice(error.message)
    } else {
      setPage('Overview')
      setNotice('')
    }
  }

  // Show loading screen
  if (authLoading) {
    return (
      <div className="app-shell">
        <h2>Loading Routino...</h2>
      </div>
    )
  }

  // Show login page if not authenticated
  if (!session) {
    return <Auth />
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Route size={22} />
          </div>
          <span>routino<span className="brand-dot">.</span></span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {nav.map(([label, Icon]) => (
            <button
              key={label}
              onClick={() => setPage(label)}
              className={`nav-item ${page === label ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>

              {label === 'My Tasks' && (
                <small>
                  {tasks.filter(t => t.status !== 'completed').length}
                </small>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="pro-card">
            <div className="pro-icon">
              <Sparkles size={17} />
            </div>
            <b>Your day, in sync.</b>
            <p>Small steps. Better days.</p>
          </div>

          <div className="profile">
            <div className="avatar">R</div>
            <div>
              <b>{session?.user?.email || 'Routino User'}</b>
              <span>Personal workspace</span>
            </div>
            <CircleHelp size={17} />
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <b>{page}</b>
          </div>

          <div className="top-actions">
            <span className="today-pill">
              <CalendarDays size={15} />
              {new Date().toLocaleDateString(undefined, {
                weekday: 'short',
                month: 'short',
                day: 'numeric'
              })}
            </span>

            <button
              className="button button-secondary"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <div className="content">
          {notice && (
            <div className="notice">
              <CircleHelp size={16} />
              {notice}
              <button onClick={() => setNotice('')}>×</button>
            </div>
          )}

          {page === 'Overview' && (
            <Dashboard
              tasks={tasks}
              blocks={blocks}
              progress={progress}
              input={input}
              setInput={setInput}
              capture={capture}
              loading={loading}
              generate={generate}
              replan={replan}
              setPage={setPage}
              completeTask={completeTask}
            />
          )}

          {page === 'My Tasks' && (
            <Tasks
              tasks={tasks}
              newTitle={newTitle}
              setNewTitle={setNewTitle}
              newDuration={newDuration}
              setNewDuration={setNewDuration}
              newPriority={newPriority}
              setNewPriority={setNewPriority}
              addTask={addTask}
              completeTask={completeTask}
              removeTask={removeTask}
            />
          )}

          {page === 'Daily Schedule' && (
            <Schedule
              blocks={blocks}
              generate={generate}
              replan={replan}
              loading={loading}
            />
          )}

          {page === 'Focus Timer' && (
            <Focus
              timer={timer}
              setTimer={setTimer}
              running={running}
              setRunning={setRunning}
            />
          )}

          {page === 'Daily Review' && (
            <Review tasks={tasks} progress={progress} />
          )}
        </div>
      </main>
    </div>
  )
}

function Dashboard({
  tasks, blocks, progress, input, setInput,
  capture, loading, generate, replan, setPage, completeTask
}) {
  const pending = tasks.filter(t => t.status !== 'completed')

  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> YOUR ADAPTIVE DAY
          </div>
          <h1>Make today <span>count.</span></h1>
          <p>Turn your plans into progress, one focused block at a time.</p>
        </div>

        <button
          className="button button-secondary"
          onClick={() => setPage('Daily Schedule')}
        >
          <CalendarDays size={16} /> View calendar
        </button>
      </div>

      <section className="hero-card">
        <div className="hero-glow" />

        <div className="hero-copy">
          <div className="hero-kicker">
            <BrainCircuit size={16} /> ROUTINO AI ASSISTANT
          </div>

          <h2>What do you need<br />to get done today?</h2>
          <p>Tell Routino in your own words. We'll help organize the rest.</p>

          <div className="capture-box">
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && capture()}
              placeholder="e.g. Study Python for 2 hours and finish my assignment..."
            />

            <button disabled={loading} onClick={capture}>
              {loading ? 'Working...' : (
                <>
                  <Sparkles size={16} /> Capture tasks
                </>
              )}
            </button>
          </div>

          <div className="prompt-hint">
            Try: “Prepare for tomorrow's exam, exercise for 30 minutes...”
          </div>
        </div>

        <div className="hero-orb">
          <div className="orb-ring ring-one" />
          <div className="orb-ring ring-two" />
          <div className="orb-core">
            <BrainCircuit size={42} />
          </div>
          <span className="orb-chip chip-top">
            <Zap size={13} /> Smart planning
          </span>
          <span className="orb-chip chip-bottom">
            <Activity size={13} /> Adaptive AI
          </span>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <h3>Your overview</h3>
          <p>A quick look at how your day is shaping up.</p>
        </div>
        <span className="muted-label">TODAY</span>
      </div>

      <div className="stats-grid">
        <Stat icon={ListTodo} label="Open tasks" value={pending.length}
          foot="Ready when you are" tone="purple" />
        <Stat icon={CheckCircle2} label="Completed"
          value={tasks.filter(t => t.status === 'completed').length}
          foot="Every step counts" tone="green" />
        <Stat icon={Target} label="Daily progress" value={`${progress}%`}
          foot="Keep the momentum" tone="blue" />
        <Stat icon={Clock3} label="Scheduled blocks" value={blocks.length}
          foot="Across your timeline" tone="orange" />
      </div>

      <div className="two-column">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h3>Priority tasks</h3>
              <p>Your next steps, all in one place.</p>
            </div>
            <button className="text-button" onClick={() => setPage('My Tasks')}>
              All tasks <ChevronRight size={15} />
            </button>
          </div>

          {tasks.slice(0, 4).map(t => (
            <TaskRow key={t.id} task={t} completeTask={completeTask} />
          ))}

          {!tasks.length && (
            <Empty text="Your task list is clear. Add a task above to get started." />
          )}
        </section>

        <section className="panel schedule-panel">
          <div className="panel-heading">
            <div>
              <h3>Today's flow</h3>
              <p>Your schedule at a glance.</p>
            </div>
            <button className="icon-button" onClick={generate} title="Generate schedule">
              <RefreshCw size={16} />
            </button>
          </div>

          {blocks.slice(0, 4).map(b => (
            <div className="mini-block" key={b.id || b.title + b.start_time}>
              <div className="time-label">{b.start_time}</div>
              <div className={`timeline-dot ${b.block_type === 'event' ? 'event-dot' : ''}`} />
              <div>
                <b>{b.title}</b>
                <span>{b.start_time} – {b.end_time}</span>
              </div>
            </div>
          ))}

          {!blocks.length && (
            <Empty text="Your timeline is waiting. Generate a schedule from your tasks." />
          )}

          <button className="button button-full button-ghost" onClick={generate}>
            Generate my day <ArrowUpRight size={16} />
          </button>
        </section>
      </div>

      <section className="replan-banner">
        <div className="replan-symbol"><RefreshCw size={22} /></div>
        <div>
          <b>Plans changed? No problem.</b>
          <p>Let Routino rearrange your remaining day around what matters.</p>
        </div>
        <button className="button button-replan" disabled={loading} onClick={replan}>
          {loading ? 'Re-planning...' : 'Re-Plan My Day'}
          <ArrowDownRight size={16} />
        </button>
      </section>
    </>
  )
}

function Stat({ icon: Icon, label, value, foot, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={19} /></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{foot}</small>
    </div>
  )
}

function TaskRow({ task, completeTask }) {
  return (
    <div className="task-row">
      <button
        className={`check-circle ${task.status === 'completed' ? 'checked' : ''}`}
        onClick={() => completeTask(task)}
      >
        {task.status === 'completed' && <Check size={13} />}
      </button>

      <div className="task-main">
        <b className={task.status === 'completed' ? 'done' : ''}>
          {task.title}
        </b>
        <span>{task.duration_minutes} min estimated</span>
      </div>

      <span className={`priority ${task.priority}`}>{task.priority}</span>
    </div>
  )
}

function Empty({ text }) {
  return (
    <div className="empty-state">
      <Command size={22} />
      <p>{text}</p>
    </div>
  )
}

function Tasks({
  tasks, newTitle, setNewTitle, newDuration, setNewDuration,
  newPriority, setNewPriority, addTask, completeTask, removeTask
}) {
  return (
    <>
      <PageTitle
        eyebrow="YOUR WORKLOAD"
        title="My tasks"
        sub="Capture, prioritize, and keep moving."
      />

      <form className="add-task-form" onSubmit={addTask}>
        <input
          value={newTitle}
          onChange={e => setNewTitle(e.target.value)}
          placeholder="Add a task..."
          required
        />

        <select
          value={newDuration}
          onChange={e => setNewDuration(e.target.value)}
        >
          <option value="15">15 min</option>
          <option value="30">30 min</option>
          <option value="45">45 min</option>
          <option value="60">1 hour</option>
          <option value="90">90 min</option>
          <option value="120">2 hours</option>
        </select>

        <select
          value={newPriority}
          onChange={e => setNewPriority(e.target.value)}
        >
          <option value="high">High Priority</option>
          <option value="medium">Medium Priority</option>
          <option value="low">Low Priority</option>
        </select>

        <button className="button button-primary" type="submit">
          <Plus size={16} /> Add task
        </button>
      </form>

      <section className="panel">
        {tasks.map(t => (
          <div className="task-row" key={t.id}>
            <button
              className={`check-circle ${t.status === 'completed' ? 'checked' : ''}`}
              onClick={() => completeTask(t)}
            >
              {t.status === 'completed' && <Check size={13} />}
            </button>

            <div className="task-main">
              <b className={t.status === 'completed' ? 'done' : ''}>
                {t.title}
              </b>
              <span>
                {t.duration_minutes} min · {t.energy_required || 'medium'} energy
              </span>
            </div>

            <span className={`priority ${t.priority}`}>
              {t.priority}
            </span>

            <button
              className="icon-button danger"
              onClick={() => removeTask(t)}
            >
              <Trash2 size={16} />
            </button>
          </div>
        ))}

        {!tasks.length && (
          <Empty text="No tasks yet. Add your first task above." />
        )}
      </section>
    </>
  )
}

function Schedule({ blocks, generate, replan, loading }) {
  return (
    <>
      <PageTitle
        eyebrow="YOUR DAY, ORGANIZED"
        title="Daily schedule"
        sub="A flexible timeline built around your priorities."
      />

      <div className="schedule-actions">
        <button className="button button-secondary" onClick={generate} disabled={loading}>
          <RefreshCw size={15} /> Generate schedule
        </button>

        <button className="button button-primary" onClick={replan} disabled={loading}>
          <Sparkles size={15} /> Re-Plan My Day
        </button>
      </div>

      <section className="panel timeline-panel">
        {blocks.map((b, i) => (
          <div className="full-block" key={b.id || i}>
            <div className="full-time">
              {b.start_time}
              <span>{b.end_time}</span>
            </div>

            <div className="full-line">
              <div className={`full-dot ${b.block_type === 'event' ? 'event-dot' : ''}`} />
            </div>

            <div className="block-card">
              <div>
                <span className="block-type">
                  {b.block_type === 'event' ? 'FIXED COMMITMENT' : 'PLANNED TASK'}
                </span>
                <h3>{b.title}</h3>
              </div>

              <span className="block-duration">
                {Math.max(0, parseInt(b.end_time) - parseInt(b.start_time)) * 60 +
                  parseInt(b.end_time.slice(3)) -
                  parseInt(b.start_time.slice(3))} min
              </span>
            </div>
          </div>
        ))}

        {!blocks.length && (
          <Empty text="No schedule generated yet. Add tasks and generate your day." />
        )}
      </section>
    </>
  )
}

function Focus({ timer, setTimer, running, setRunning }) {
  return (
    <>
      <PageTitle
        eyebrow="DEEP WORK"
        title="Focus timer"
        sub="Give one important task your full attention."
      />

      <div className="focus-wrap">
        <div className="focus-card">
          <div className="focus-label">
            <Flame size={16} /> FOCUS SESSION
          </div>

          <h2>One thing at a time.</h2>

          <div className="timer-ring">
            <div>
              <strong>{fmt(timer)}</strong>
              <span>{running ? 'STAY IN THE FLOW' : 'READY WHEN YOU ARE'}</span>
            </div>
          </div>

          <div className="timer-buttons">
            <button className="button button-primary" onClick={() => setRunning(!running)}>
              {running ? 'Pause session' : 'Start focus'}
            </button>

            <button
              className="button button-secondary"
              onClick={() => {
                setRunning(false)
                setTimer(25 * 60)
              }}
            >
              Reset
            </button>
          </div>

          <div className="timer-presets">
            {[15, 25, 45, 60].map(m => (
              <button
                key={m}
                onClick={() => {
                  setRunning(false)
                  setTimer(m * 60)
                }}
              >
                {m} min
              </button>
            ))}
          </div>
        </div>
      </div>
    </>
  )
}

function Review({ tasks, progress }) {
  return (
    <>
      <PageTitle
        eyebrow="REFLECT & IMPROVE"
        title="Daily review"
        sub="Notice your progress. Learn what works."
      />

      <div className="stats-grid">
        <Stat
          icon={CheckCircle2}
          label="Tasks completed"
          value={tasks.filter(t => t.status === 'completed').length}
          foot="Finished tasks"
          tone="green"
        />

        <Stat
          icon={Target}
          label="Completion rate"
          value={`${progress}%`}
          foot="Of tracked tasks"
          tone="purple"
        />

        <Stat
          icon={ListTodo}
          label="Still open"
          value={tasks.filter(t => t.status !== 'completed').length}
          foot="Can be replanned"
          tone="orange"
        />

        <Stat
          icon={Activity}
          label="Daily momentum"
          value={progress >= 70 ? 'Strong' : progress >= 40 ? 'Growing' : 'Starting'}
          foot="Keep building consistency"
          tone="blue"
        />
      </div>

      <section className="panel review-panel">
        <h3>Today's reflection</h3>
        <p>Your progress is based on tasks marked completed in Routino.</p>

        <div className="progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>

        <b>{progress}% of tasks completed</b>

        <p className="review-tip">
          Tip: If a task regularly takes longer than expected, increase its
          estimated duration tomorrow. A realistic plan is better than an
          overloaded one.
        </p>
      </section>
    </>
  )
}

function PageTitle({ eyebrow, title, sub }) {
  return (
    <div className="page-title">
      <div className="eyebrow">{eyebrow}</div>
      <h1>{title}</h1>
      <p>{sub}</p>
    </div>
  )
}
