import { useState } from 'react'
import { NotesView } from './components/NotesView'
import { TaskView } from './components/TaskView'
import { tasks } from './lib/tasks'

const topics = [...new Set(tasks.map((t) => t.topic))]

const tab = 'min-h-11 border-b-3 border-transparent aria-[current]:border-ink aria-[current]:font-bold'

export default function App() {
  const [task, setTask] = useState(tasks[0])
  const [notes, setNotes] = useState(false)
  return (
    <div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
        <div>
          <p className="font-hand text-3xl">Crash Your Math</p>
          <p className="text-lg">Don't mark the mistake. Play it.</p>
        </div>
        <nav aria-label="Topics" className="flex flex-wrap gap-x-5 sm:gap-x-6">
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => {
                setNotes(false)
                if (topic !== task.topic) setTask(tasks.find((t) => t.topic === topic)!)
              }}
              aria-current={!notes && topic === task.topic ? 'true' : undefined}
              className={tab}
            >
              {topic}
            </button>
          ))}
          <button type="button" onClick={() => setNotes(true)} aria-current={notes ? 'true' : undefined} className={tab}>My notes</button>
        </nav>
      </header>
      {notes ? (
        <NotesView />
      ) : (
        <TaskView key={task.id} task={task} siblings={tasks.filter((t) => t.topic === task.topic)} onSwitch={setTask} />
      )}
    </div>
  )
}
