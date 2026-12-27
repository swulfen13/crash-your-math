import { useState } from 'react'
import { TaskView } from './components/TaskView'
import { tasks } from './lib/tasks'

const topics = [...new Set(tasks.map((t) => t.topic))]

export default function App() {
  const [task, setTask] = useState(tasks[0])
  const siblings = tasks.filter((t) => t.topic === task.topic)
  const tab = 'min-h-11 border-b-3 border-transparent aria-[current]:border-margin aria-[current]:font-bold'
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
        <p className="font-hand text-3xl">Crash Your Math</p>
        <nav aria-label="Topics" className="flex flex-wrap gap-x-5 sm:gap-x-6">
          {topics.map((topic) => (
            <button key={topic} type="button" onClick={() => setTask(tasks.find((t) => t.topic === topic)!)} aria-current={topic === task.topic ? 'true' : undefined} className={tab}>
              {topic}
            </button>
          ))}
        </nav>
      </header>
      {siblings.length > 1 && (
        <nav aria-label={`${task.topic} problems`} className="mt-3 flex flex-wrap gap-x-6">
          {siblings.map((t) => (
            <button key={t.id} type="button" onClick={() => setTask(t)} aria-current={t === task ? 'true' : undefined} className={tab}>
              {t.title}
            </button>
          ))}
        </nav>
      )}
      <TaskView key={task.id} task={task} />
    </div>
  )
}
