import React, { useState, useEffect } from 'react';
import { driveTasksApi } from '../../api/client';
import { useApp } from '../../contexts/AppContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import ConfirmModal from '../../components/ui/ConfirmModal';
import EmptyState from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/TableSkeleton';

const INITIAL_TASK = {
  title: '',
  description: '',
  assigned_to: 'انباردار شیفت ۱',
  priority: 'high',
  due_date: '1405/02/20',
  status: 'todo',
};

const TasksPage = () => {
  const { showToast } = useApp();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAddModal, setIsAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [newTask, setNewTask] = useState(INITIAL_TASK);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await driveTasksApi.getTasks();
      setTasks(res.data);
    } catch (err) {
      console.error(err);
      showToast('خطا در بارگذاری تسک‌ها', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleStatus = async (task) => {
    const nextStatus = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
    try {
      await driveTasksApi.updateTask(task.id, { status: nextStatus });
      showToast(`وضعیت تسک «${task.title}» بروزرسانی شد.`);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در تغییر وضعیت تسک', 'error');
    }
  };

  const openCreateModal = () => {
    setEditingTask(null);
    setNewTask(INITIAL_TASK);
    setIsAddModal(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setNewTask({
      title: task.title || '',
      description: task.description || '',
      assigned_to: task.assigned_to || 'انباردار شیفت ۱',
      priority: task.priority || 'high',
      due_date: task.due_date || '1405/02/20',
      status: task.status || 'todo',
    });
    setIsAddModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editingTask) {
        await driveTasksApi.updateTask(editingTask.id, newTask);
        showToast(`وظیفه «${newTask.title}» با موفقیت ویرایش شد.`);
      } else {
        await driveTasksApi.createTask(newTask);
        showToast(`تسک عملیاتی «${newTask.title}» ایجاد شد.`);
      }
      setIsAddModal(false);
      setEditingTask(null);
      setNewTask(INITIAL_TASK);
      loadData();
    } catch (err) {
      console.error(err);
      showToast(editingTask ? 'خطا در ویرایش تسک' : 'خطا در ایجاد تسک', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await driveTasksApi.deleteTask(deleteTarget.id);
      showToast(`وظیفه «${deleteTarget.title}» حذف شد.`, 'info');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      console.error(err);
      showToast('خطا در حذف وظیفه', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon="fa-clipboard-check"
        tone="purple"
        title="یادآور وظایف و کنترل‌های دوره‌ای انبار امدادی"
        subtitle="چک‌لیست‌های ایمنی، پایش کپسول‌های اطفای حریق، سرویس ژنراتور و انبارگردانی فصلی"
        actions={
          <button
            type="button"
            onClick={openCreateModal}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow-xs whitespace-nowrap"
          >
            <i className="fa-solid fa-plus text-[11px]" aria-hidden="true"></i>
            <span>تعریف وظیفه جدید</span>
          </button>
        }
      />

      {/* Tasks List */}
      {loading ? (
        <CardGridSkeleton count={3} colsClass="grid-cols-1" />
      ) : tasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
          <EmptyState
            icon="fa-clipboard-check"
            title="وظیفه‌ای ثبت نشده است"
            description="اولین چک‌لیست ایمنی یا بازرسی دوره‌ای را ثبت کنید."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(task)}
                  aria-label={`تغییر وضعیت وظیفه ${task.title}`}
                  title="تغییر وضعیت انجام"
                  className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black transition shrink-0 mt-0.5 ${
                    task.status === 'done'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : task.status === 'in_progress'
                      ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                      : 'border-2 border-slate-300 dark:border-slate-700 text-transparent hover:border-purple-500'
                  }`}
                >
                  <i className="fa-solid fa-check" aria-hidden="true"></i>
                </button>
                <div className="min-w-0">
                  <div
                    className={`font-black text-sm text-slate-900 dark:text-white ${
                      task.status === 'done' ? 'line-through text-slate-400 dark:text-slate-500' : ''
                    }`}
                  >
                    {task.title}
                  </div>
                  {task.description && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{task.description}</div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 mt-2">
                    <span>
                      <i className="fa-solid fa-user ml-1" aria-hidden="true"></i>
                      {task.assigned_to}
                    </span>
                    <span>
                      <i className="fa-solid fa-calendar-day ml-1" aria-hidden="true"></i>
                      مهلت: <span dir="ltr" className="font-mono">{task.due_date}</span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                    task.priority === 'high'
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                      : task.priority === 'medium'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300'
                  }`}
                >
                  {task.priority === 'high' ? 'فوری حیاتی' : task.priority === 'medium' ? 'متوسط' : 'عادی'}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                    task.status === 'done'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                      : task.status === 'in_progress'
                      ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {task.status === 'done' ? 'انجام شد' : task.status === 'in_progress' ? 'در حال انجام' : 'اقدام نشده'}
                </span>
                <button
                  type="button"
                  onClick={() => openEditModal(task)}
                  aria-label={`ویرایش وظیفه ${task.title}`}
                  title="ویرایش وظیفه"
                  className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
                >
                  <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(task)}
                  aria-label={`حذف وظیفه ${task.title}`}
                  title="حذف وظیفه"
                  className="w-8 h-8 inline-flex items-center justify-center text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition"
                >
                  <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Task Modal */}
      <Modal
        open={isAddModal}
        onClose={() => {
          setIsAddModal(false);
          setEditingTask(null);
        }}
        title={editingTask ? `ویرایش وظیفه «${editingTask.title}»` : 'تعریف وظیفه یا بازرسی دوره‌ای'}
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3.5 text-xs">
          <div>
            <label htmlFor="tsk-title" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              عنوان وظیفه / بازرسی
            </label>
            <input
              id="tsk-title"
              type="text"
              required
              placeholder="مثال: تست دوره‌ای ژنراتور سوله ۲..."
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-purple-500 font-bold dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="tsk-desc" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              شرح دستورالعمل بازرسی
            </label>
            <textarea
              id="tsk-desc"
              rows={2}
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-purple-500 dark:text-slate-100"
            ></textarea>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="tsk-assignee" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                مسئول انجام
              </label>
              <input
                id="tsk-assignee"
                type="text"
                required
                value={newTask.assigned_to}
                onChange={(e) => setNewTask({ ...newTask, assigned_to: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-purple-500 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="tsk-prio" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                اولویت
              </label>
              <select
                id="tsk-prio"
                value={newTask.priority}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-purple-500 dark:text-slate-100"
              >
                <option value="high">فوری و حیاتی</option>
                <option value="medium">متوسط</option>
                <option value="low">عادی</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tsk-due" className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              مهلت انجام (Due Date)
            </label>
            <input
              id="tsk-due"
              type="text"
              dir="ltr"
              value={newTask.due_date}
              onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 outline-none focus:border-purple-500 font-mono text-left dark:text-slate-100"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsAddModal(false);
                setEditingTask(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold transition"
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold transition"
            >
              {editingTask ? 'ذخیره تغییرات' : 'ثبت وظیفه'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="حذف وظیفه"
        message={
          deleteTarget
            ? `آیا از حذف وظیفه «${deleteTarget.title}» اطمینان دارید؟`
            : ''
        }
      />
    </div>
  );
};

export default TasksPage;
