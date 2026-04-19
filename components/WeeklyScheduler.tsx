'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors
} from '@dnd-kit/core';

type DayId = 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

type CategoryKey = 'work' | 'personal' | 'study' | 'health';

type Task = {
  id: string;
  title: string;
  category: CategoryKey;
  day: DayId;
};

const days = [
  { id: 'monday' as DayId, label: 'Monday' },
  { id: 'tuesday' as DayId, label: 'Tuesday' },
  { id: 'wednesday' as DayId, label: 'Wednesday' },
  { id: 'thursday' as DayId, label: 'Thursday' },
  { id: 'friday' as DayId, label: 'Friday' },
  { id: 'saturday' as DayId, label: 'Saturday' },
  { id: 'sunday' as DayId, label: 'Sunday' }
];

const categories: Record<CategoryKey, { label: string; tone: string; badge: string }> = {
  work: { label: 'Work', tone: 'bg-sky-100 text-sky-900', badge: 'bg-sky-500' },
  personal: { label: 'Personal', tone: 'bg-emerald-100 text-emerald-900', badge: 'bg-emerald-500' },
  study: { label: 'Study', tone: 'bg-violet-100 text-violet-900', badge: 'bg-violet-500' },
  health: { label: 'Health', tone: 'bg-amber-100 text-amber-900', badge: 'bg-amber-500' }
};

function TaskCard({ task, onRemove }: { task: Task; onRemove: (id: string) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: task.id });
  const style = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`rounded-3xl border border-slate-200 bg-white p-4 shadow-soft transition shadow-sm ${isDragging ? 'opacity-80 ring-2 ring-sky-300' : ''}`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">{task.title}</p>
          <p className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${categories[task.category].tone}`}>
            {categories[task.category].label}
          </p>
        </div>
        <button
          type="button"
          onClick={e => {
            e.stopPropagation();
            onRemove(task.id);
          }}
          className="rounded-full border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
        >
          Remove
        </button>
      </div>
      <div className="flex items-center justify-between">
        <span className={`h-3 w-3 rounded-full ${categories[task.category].badge}`} />
      </div>
    </div>
  );
}

function DayColumn({ dayId, label, tasks, activeId, onRemove }: { dayId: DayId; label: string; tasks: Task[]; activeId: string | null; onRemove: (id: string) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: dayId });

  return (
    <div className="flex min-h-[220px] flex-col rounded-[2rem] border border-slate-200 bg-white p-4 shadow-sm transition">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-slate-500">{label}</h3>
          <p className="text-3xl font-semibold text-slate-900">{tasks.length}</p>
        </div>
        <div className={`h-3 w-3 rounded-full ${isOver ? 'bg-sky-400' : 'bg-slate-200'}`} />
      </div>
      <div
        ref={setNodeRef}
        className={`flex min-h-[220px] flex-col gap-3 rounded-[1.5rem] border border-dashed transition-all ${isOver ? 'border-sky-300 bg-sky-50' : 'border-slate-200 bg-slate-50'}`}
      >
        {tasks.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-slate-500">
            Drop tasks here
          </div>
        ) : (
          tasks.map(task => <TaskCard key={task.id} task={task} onRemove={onRemove} />)
        )}
      </div>
    </div>
  );
}

export default function WeeklyScheduler() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState('');
  const [selectedDay, setSelectedDay] = useState<DayId>('monday');
  const [category, setCategory] = useState<CategoryKey>('work');
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    const stored = window.localStorage.getItem('weekly-schedule-tasks');
    if (stored) {
      try {
        setTasks(JSON.parse(stored) as Task[]);
      } catch (error) {
        console.error('Unable to parse saved tasks', error);
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem('weekly-schedule-tasks', JSON.stringify(tasks));
  }, [tasks]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const groupedDays = useMemo(
    () =>
      days.map(day => ({
        ...day,
        tasks: tasks.filter(task => task.day === day.id)
      })),
    [tasks]
  );

  const handleAddTask = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;

    const newTask: Task = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      title: title.trim(),
      category,
      day: selectedDay
    };

    setTasks(prev => [newTask, ...prev]);
    setTitle('');
    setCategory('work');
    setSelectedDay('monday');
  };

  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveId(active.id as string);
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;

    const destination = over.id as DayId;
    setTasks(prev =>
      prev.map(task => (task.id === active.id ? { ...task, day: destination } : task))
    );
  };

  const handleRemoveTask = (id: string) => {
    setTasks(prev => prev.filter(task => task.id !== id));
  };

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 rounded-[2rem] border border-slate-200 bg-white p-8 shadow-soft">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-slate-400">Weekly Schedule Manager</p>
              <h1 className="mt-3 text-4xl font-semibold text-slate-950 sm:text-5xl">Organize your week with clean drag-and-drop workflow.</h1>
            </div>
          </div>

          <form onSubmit={handleAddTask} className="grid gap-4 md:grid-cols-[2fr_1fr_1fr_auto]">
            <label className="block rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
              <span className="text-sm font-semibold text-slate-700">Task title</span>
              <input
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Write a task name"
                className="mt-3 w-full border-0 bg-transparent text-lg text-slate-900 outline-none placeholder:text-slate-400"
              />
            </label>
            <label className="block rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
              <span className="text-sm font-semibold text-slate-700">Category</span>
              <select
                value={category}
                onChange={e => setCategory(e.target.value as CategoryKey)}
                className="mt-3 w-full border-0 bg-transparent text-slate-900 outline-none"
              >
                {Object.entries(categories).map(([key, value]) => (
                  <option key={key} value={key}>{value.label}</option>
                ))}
              </select>
            </label>
            <label className="block rounded-[1.5rem] border border-slate-200 bg-slate-50 p-4">
              <span className="text-sm font-semibold text-slate-700">Day</span>
              <select
                value={selectedDay}
                onChange={e => setSelectedDay(e.target.value as DayId)}
                className="mt-3 w-full border-0 bg-transparent text-slate-900 outline-none"
              >
                {days.map(day => (
                  <option key={day.id} value={day.id}>{day.label}</option>
                ))}
              </select>
            </label>
            <button className="rounded-[1.5rem] bg-slate-900 px-6 py-4 text-sm font-semibold text-white transition hover:bg-slate-800">
              Add task
            </button>
          </form>
        </div>

        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
          <div className="flex justify-center">
            <section className="w-full max-w-4xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-soft">
              <h2 className="text-xl font-semibold text-slate-900">Task board</h2>
              <p className="mt-2 text-sm text-slate-500">Move cards across the week to reflect your schedule.</p>
              <div className="mt-6 grid gap-4 grid-cols-2">
                {groupedDays.map(day => (
                  <DayColumn key={day.id} dayId={day.id} label={day.label} tasks={day.tasks} activeId={activeId} onRemove={handleRemoveTask} />
                ))}
              </div>
            </section>
          </div>
        </DndContext>
      </div>
    </main>
  );
}
