"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/lib/types";
import { itemImage } from "@/lib/types";
import { resizeImage } from "@/lib/resize";

type CatForm = { id?: number; name: string; emoji: string; min_select: number; max_select: number; active: boolean };
type ItemForm = { id?: number; category_id: number; name: string; description: string; available: boolean; image_id: number | null; image_url: string };

export default function MenuManager({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [catForm, setCatForm] = useState<CatForm | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm | null>(null);
  const refresh = () => start(() => router.refresh());

  async function api(url: string, init: RequestInit) {
    const res = await fetch(url, init);
    if (!res.ok) {
      alert((await res.json().catch(() => ({}))).error || "حصلت مشكلة");
      return false;
    }
    refresh();
    return true;
  }
  const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">📦 المنيو</h1>
        <button className="btn-primary py-2" onClick={() => setCatForm({ name: "", emoji: "🍽️", min_select: 1, max_select: 1, active: true })}>
          ➕ قسم جديد
        </button>
      </div>
      <div className="card grid gap-1.5 p-3 text-xs text-stone-600 sm:grid-cols-2">
        <span>✏️ <b>تعديل القسم:</b> الاسم، الأيقونة، وعدد الاختيارات</span>
        <span>↑↓ <b>ترتيب الأقسام</b> زي ما هتظهر لولي الأمر</span>
        <span>📷 <b>اضغط على صورة الصنف</b> عشان تغيرها أو تعدل الاسم أو تنقله لقسم تاني</span>
        <span>🟢 <b>المفتاح:</b> متاح / مش متاح (يختفي من عند الأهالي)</span>
      </div>

      {categories.map((c, ci) => (
        <section key={c.id} className={`card overflow-hidden ${c.active ? "" : "opacity-60"}`}>
          <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 bg-stone-50/60 p-3">
            <span className="text-3xl">{c.emoji}</span>
            <div className="flex-1">
              <div className="text-lg font-black">
                {c.name} {!c.active && <span className="chip bg-stone-200 text-stone-600 ring-stone-300">مخفي</span>}
              </div>
              <div className="text-xs text-stone-500">
                {c.min_select === c.max_select ? `يختار ${c.max_select}` : `يختار من ${c.min_select} لـ ${c.max_select}`} · {c.items.length} صنف
              </div>
            </div>
            <div className="flex gap-1">
              <IconBtn title="لفوق" disabled={ci === 0} onClick={() => api(`/api/admin/categories/${c.id}`, json("PATCH", { move: "up" }))}>↑</IconBtn>
              <IconBtn title="لتحت" disabled={ci === categories.length - 1} onClick={() => api(`/api/admin/categories/${c.id}`, json("PATCH", { move: "down" }))}>↓</IconBtn>
              <IconBtn title="تعديل" onClick={() => setCatForm({ ...c })}>✏️</IconBtn>
              <IconBtn
                title="حذف"
                onClick={() => confirm(`حذف قسم "${c.name}" وكل الأصناف اللي فيه؟`) && api(`/api/admin/categories/${c.id}`, { method: "DELETE" })}
              >
                🗑️
              </IconBtn>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3 lg:grid-cols-5">
            {c.items.map((it, ii) => (
              <div key={it.id} className={`overflow-hidden rounded-2xl ring-1 ring-black/5 ${it.available ? "bg-white" : "bg-stone-100"}`}>
                <button className="block aspect-[4/3] w-full bg-stone-50" onClick={() => setItemForm({ ...it })}>
                  {itemImage(it) ? (
                    <img src={itemImage(it)} alt="" className={`size-full object-cover ${it.available ? "" : "grayscale"}`} />
                  ) : (
                    <div className="grid size-full place-items-center text-xs text-stone-400">
                      <span className="text-3xl">{c.emoji}</span>+ صورة
                    </div>
                  )}
                </button>
                <div className="p-2">
                  <div className="line-clamp-2 min-h-10 text-sm font-bold leading-5">{it.name}</div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <Toggle on={it.available} onChange={(v) => api(`/api/admin/items/${it.id}`, json("PATCH", { available: v }))} />
                    <span className="flex gap-0.5">
                      <button title="قدّم" disabled={ii === 0} className="grid size-7 place-items-center rounded-lg bg-stone-100 text-xs disabled:opacity-25" onClick={() => api(`/api/admin/items/${it.id}`, json("PATCH", { move: "up" }))}>→</button>
                      <button title="أخّر" disabled={ii === c.items.length - 1} className="grid size-7 place-items-center rounded-lg bg-stone-100 text-xs disabled:opacity-25" onClick={() => api(`/api/admin/items/${it.id}`, json("PATCH", { move: "down" }))}>←</button>
                    </span>
                    <button className="text-xs font-bold text-brand-600" onClick={() => setItemForm({ ...it })}>تعديل</button>
                  </div>
                </div>
              </div>
            ))}
            <button
              className="grid aspect-[4/3] place-items-center rounded-2xl border-2 border-dashed border-brand-200 text-sm font-bold text-brand-600 hover:bg-brand-50 sm:aspect-auto sm:min-h-40"
              onClick={() => setItemForm({ category_id: c.id, name: "", description: "", available: true, image_id: null, image_url: "" })}
            >
              ➕ صنف جديد
            </button>
          </div>
        </section>
      ))}

      {catForm && <CategoryModal form={catForm} onClose={() => setCatForm(null)} onSave={async (f) => {
        const ok = await api(f.id ? `/api/admin/categories/${f.id}` : "/api/admin/categories", json(f.id ? "PATCH" : "POST", f));
        if (ok) setCatForm(null);
      }} />}
      {itemForm && (
        <ItemModal
          form={itemForm}
          categories={categories}
          onClose={() => setItemForm(null)}
          onDelete={async () => {
            if (itemForm.id && confirm("حذف الصنف؟") && (await api(`/api/admin/items/${itemForm.id}`, { method: "DELETE" }))) setItemForm(null);
          }}
          onSave={async (fd) => {
            const ok = await api(itemForm.id ? `/api/admin/items/${itemForm.id}` : "/api/admin/items", { method: itemForm.id ? "PATCH" : "POST", body: fd });
            if (ok) setItemForm(null);
          }}
        />
      )}
    </div>
  );
}

function IconBtn(p: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...p} className="grid size-9 place-items-center rounded-xl bg-white text-sm ring-1 ring-black/10 hover:bg-stone-50 disabled:opacity-30" />;
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      className={`relative h-6 w-11 rounded-full transition ${on ? "bg-emerald-500" : "bg-stone-300"}`}
      title={on ? "متاح" : "مش متاح"}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${on ? "start-[1.375rem]" : "start-0.5"}`} />
    </button>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose}>
      <div className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-5 sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black">{title}</h2>
          <button onClick={onClose} className="grid size-8 place-items-center rounded-full bg-stone-100">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const EMOJIS = ["🥪", "🥕", "🍎", "🍪", "🧃", "🥗", "🍝", "🧀", "🥛", "🍌", "🥐", "🍫", "🥜", "🍽️"];

function CategoryModal({ form, onClose, onSave }: { form: CatForm; onClose: () => void; onSave: (f: CatForm) => void }) {
  const [f, setF] = useState(form);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={form.id ? "تعديل القسم" : "قسم جديد"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          await onSave(f);
          setBusy(false);
        }}
      >
        <div>
          <label className="label">اسم القسم</label>
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="مثال: سناك" autoFocus />
        </div>
        <div>
          <label className="label">الأيقونة</label>
          <div className="flex flex-wrap gap-1.5">
            {EMOJIS.map((em) => (
              <button type="button" key={em} onClick={() => setF({ ...f, emoji: em })} className={`grid size-10 place-items-center rounded-xl text-xl ${f.emoji === em ? "bg-brand-100 ring-2 ring-brand-500" : "bg-stone-50"}`}>
                {em}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">أقل عدد</label>
            <input type="number" min={0} className="input" value={f.min_select} onChange={(e) => setF({ ...f, min_select: Number(e.target.value) })} />
          </div>
          <div>
            <label className="label">أقصى عدد</label>
            <input type="number" min={1} className="input" value={f.max_select} onChange={(e) => setF({ ...f, max_select: Number(e.target.value) })} />
          </div>
        </div>
        <p className="text-xs text-stone-500">لو "أقل عدد" = 0 يبقى القسم اختياري. لو الاتنين نفس الرقم يبقى لازم يختار العدد ده بالظبط.</p>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} className="size-4 accent-brand-500" />
          ظاهر لأولياء الأمور
        </label>
        <button className="btn-primary w-full" disabled={busy}>حفظ</button>
      </form>
    </Modal>
  );
}

function ItemModal({
  form,
  categories,
  onClose,
  onSave,
  onDelete,
}: {
  form: ItemForm;
  categories: Category[];
  onClose: () => void;
  onSave: (fd: FormData) => void;
  onDelete: () => void;
}) {
  const [f, setF] = useState(form);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>(itemImage(form));
  const [removeImage, setRemoveImage] = useState(false);
  const [busy, setBusy] = useState(false);
  const cat = categories.find((c) => c.id === f.category_id);

  return (
    <Modal title={form.id ? "تعديل الصنف" : `صنف جديد · ${cat?.emoji} ${cat?.name}`} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const fd = new FormData();
          fd.append("category_id", String(f.category_id));
          fd.append("name", f.name);
          fd.append("description", f.description);
          fd.append("available", String(f.available));
          if (file) fd.append("image", file);
          if (removeImage) fd.append("remove_image", "true");
          await onSave(fd);
          setBusy(false);
        }}
      >
        <label className="block cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed border-stone-200 hover:border-brand-300">
          <div className="grid aspect-[4/3] place-items-center bg-stone-50">
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <span className="text-center text-sm font-bold text-stone-400"><span className="block text-4xl">📷</span>اضغط لرفع صورة</span>}
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const raw = e.target.files?.[0];
              if (!raw) return;
              const small = await resizeImage(raw, 800, 0.82);
              setFile(small);
              setRemoveImage(false);
              setPreview(URL.createObjectURL(small));
            }}
          />
        </label>
        {preview && (
          <button type="button" className="text-xs font-bold text-rose-600" onClick={() => { setPreview(""); setFile(null); setRemoveImage(true); }}>
            شيل الصورة
          </button>
        )}
        {form.id && (
          <div>
            <label className="label">القسم</label>
            <select className="input" value={f.category_id} onChange={(e) => setF({ ...f, category_id: Number(e.target.value) })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="label">اسم الصنف</label>
          <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="مثال: ساندوتش جبنة رومي" />
        </div>
        <div>
          <label className="label">وصف قصير <span className="font-normal text-stone-400">(اختياري)</span></label>
          <input className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="مثال: عيش فينو" />
        </div>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input type="checkbox" checked={f.available} onChange={(e) => setF({ ...f, available: e.target.checked })} className="size-4 accent-brand-500" />
          متاح للطلب
        </label>
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={busy}>حفظ</button>
          {form.id && <button type="button" className="btn-danger" onClick={onDelete}>حذف</button>}
        </div>
      </form>
    </Modal>
  );
}
