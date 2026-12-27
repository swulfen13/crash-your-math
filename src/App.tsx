import { useState } from 'react'
import { TaskView } from './components/TaskView'
import { tasks } from './lib/tasks'

const topics = [...new Set(tasks.map((t) => t.topic))]

export default function App() {
  const [task, setTask] = useState(tasks[0])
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
              onClick={() => setTask(tasks.find((t) => t.topic === topic)!)}
              aria-current={topic === task.topic ? 'true' : undefined}
              className="min-h-11 border-b-3 border-transparent aria-[current]:border-ink aria-[current]:font-bold"
            >
              {topic}
            </button>
          ))}
        </nav>
      </header>
      <TaskView key={task.id} task={task} sibling={tasks.find((t) => t.topic === task.topic && t !== task)} onSwitch={setTask} />
    </div>
  )
}
