import { useEffect, useState } from 'react'
import { ClassView } from './components/ClassView'
import { DetectiveView } from './components/DetectiveView'
import { InstallButton } from './components/InstallButton'
import { NotesView } from './components/NotesView'
import { TaskView } from './components/TaskView'
import { readHash, type Shared } from './lib/share'
import { tasks } from './lib/tasks'

const topics = [...new Set(tasks.map((t) => t.topic))]

const tab = 'min-h-11 border-b-3 border-transparent aria-[current]:border-ink aria-[current]:font-bold'
type View = 'tasks' | 'notes' | 'detective' | 'class'
const viewOf = (shared: Shared): View => (shared?.type === 'notes' ? 'notes' : shared?.type === 'case' ? 'detective' : shared?.type === 'class' ? 'class' : 'tasks')

export default function App() {
  const [task, setTask] = useState(tasks[0])
  const [shared, setShared] = useState<Shared>(() => readHash(location.hash))
  const [view, setView] = useState<View>(() => viewOf(shared))
  /** Every opened link starts its page anew. */
  const [opened, setOpened] = useState(0)

  useEffect(() => {
    const open = () => {
      const next = readHash(location.hash)
      if (!next) return
      setShared(next)
      setView(viewOf(next))
      setOpened((n) => n + 1)
    }
    window.addEventListener('hashchange', open)
    return () => window.removeEventListener('hashchange', open)
  }, [])

  /** Leaves what a link brought along. */
  function go(next: View) {
    if (shared) history.replaceState(null, '', location.pathname + location.search)
    setShared(null)
    setView(next)
    if (shared) setOpened((n) => n + 1)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <p className="font-hand text-3xl">Crash Your Math</p>
          <p className="text-lg">Don't mark the mistake. Play it.</p>
        </div>
        <nav aria-label="Topics" className="flex flex-wrap gap-x-5 lg:gap-x-6">
          <button type="button" onClick={() => go('notes')} aria-current={view === 'notes' ? 'true' : undefined} className={tab}>My notes</button>
          <button type="button" onClick={() => go('detective')} aria-current={view === 'detective' ? 'true' : undefined} className={tab}>Detective</button>
          <button type="button" onClick={() => go('class')} aria-current={view === 'class' ? 'true' : undefined} className={tab}>Class</button>
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                go('tasks')
                if (topic !== task.topic) setTask(tasks.find((t) => t.topic === topic)!)
              }}
              aria-current={view === 'tasks' && topic === task.topic ? 'true' : undefined}
              className={tab}
            >
              {topic}
            </button>
          ))}
        </nav>
      </header>
      {view === 'notes' ? (
        <NotesView key={opened} shared={shared?.type === 'notes' ? shared.notes : undefined} onLeaveShared={() => go('notes')} />
      ) : view === 'detective' ? (
        <DetectiveView key={opened} start={shared?.type === 'case' ? shared.seed : undefined} />
      ) : view === 'class' ? (
        <ClassView key={opened} start={shared?.type === 'class' ? shared : undefined} />
      ) : (
        <TaskView key={task.id} task={task} siblings={tasks.filter((t) => t.topic === task.topic)} onSwitch={setTask} />
      )}
      <footer className="mt-10"><InstallButton /></footer>
    </div>
  )
}
