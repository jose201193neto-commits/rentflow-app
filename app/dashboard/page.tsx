'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'
import type { Room, Tenant } from '@/lib/types'

type Tab = 'overview' | 'tenants' | 'rooms' | 'publish' | 'calendar' | 'documents'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: '📊' },
  { id: 'tenants', label: 'Tenants', icon: '👥' },
  { id: 'rooms', label: 'Rooms', icon: '🏠' },
  { id: 'publish', label: 'Publish Rooms', icon: '📢' },
  { id: 'calendar', label: 'Calendar', icon: '📅' },
  { id: 'documents', label: 'Documents', icon: '📄' },
]

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [tab, setTab] = useState<Tab>('overview')
  const [rooms, setRooms] = useState<Room[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async (uid: string) => {
    const supabase = createClient()
    const [{ data: r }, { data: t }] = await Promise.all([
      supabase.from('rooms').select('*').eq('landlord_id', uid).order('created_at', { ascending: false }),
      supabase.from('tenants').select('*').eq('landlord_id', uid).order('created_at', { ascending: false }),
    ])
    setRooms(r ?? [])
    setTenants(t ?? [])
  }, [])

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) { router.push('/login'); return }
      setUser(data.user)
      fetchData(data.user.id).finally(() => setLoading(false))
    })
  }, [router, fetchData])

  const handleLogout = async () => {
    await createClient().auth.signOut()
    router.push('/')
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
        <p className="text-gray-400 text-sm">Loading...</p>
      </div>
    </div>
  )

  const refresh = () => user && fetchData(user.id)

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col fixed h-full">
        <div className="p-6 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">R</span>
            </div>
            <span className="font-bold text-lg text-gray-900">RentFlow</span>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${tab === t.id ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-50'}`}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-gray-100">
          <div className="text-xs text-gray-400 mb-1 truncate">{user?.email}</div>
          <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-red-600 transition-colors">Sign out</button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        {tab === 'overview'  && <Overview rooms={rooms} tenants={tenants} />}
        {tab === 'tenants'   && <Tenants tenants={tenants} rooms={rooms} landlordId={user!.id} onRefresh={refresh} />}
        {tab === 'rooms'     && <Rooms rooms={rooms} landlordId={user!.id} onRefresh={refresh} />}
        {tab === 'publish'   && <PublishRooms rooms={rooms} landlordId={user!.id} onRefresh={refresh} />}
        {tab === 'calendar'  && <Calendar tenants={tenants} />}
        {tab === 'documents' && <Documents tenants={tenants} landlordId={user!.id} />}
      </main>
    </div>
  )
}

/* ── OVERVIEW ── */
function Overview({ rooms, tenants }: { rooms: Room[], tenants: Tenant[] }) {
  const totalIncome = tenants.filter(t => t.payment_status === 'paid').reduce((s, t) => s + t.rent_amount, 0)
  const available = rooms.filter(r => !tenants.find(t => t.room_id === r.id)).length
  const overdue = tenants.filter(t => t.payment_status === 'overdue').length

  const stats = [
    { label: 'Monthly Income', value: `£${totalIncome}`, sub: `${tenants.filter(t=>t.payment_status==='paid').length} paid`, up: true },
    { label: 'Active Tenants', value: tenants.length.toString(), sub: 'total', up: true },
    { label: 'Available Rooms', value: available.toString(), sub: 'to let', up: true },
    { label: 'Overdue', value: overdue.toString(), sub: overdue > 0 ? 'action needed' : 'all good', up: overdue === 0 },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Overview</h1>
      {tenants.length === 0 && rooms.length === 0 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-6 mb-8 text-center">
          <div className="text-3xl mb-3">🏠</div>
          <h2 className="font-semibold text-blue-900 mb-1">Welcome to RentFlow!</h2>
          <p className="text-blue-700 text-sm">Start by adding your first room in the <strong>Rooms</strong> tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-sm text-gray-500 mb-1">{s.label}</div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{s.value}</div>
              <div className={`text-xs font-medium ${s.up ? 'text-green-600' : 'text-red-500'}`}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Tenants</h2>
        {tenants.length === 0
          ? <p className="text-sm text-gray-400">No tenants yet. Add rooms first, then add tenants.</p>
          : tenants.map(t => (
              <div key={t.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                <div>
                  <div className="font-medium text-gray-900 text-sm">{t.full_name}</div>
                  <div className="text-xs text-gray-400">Due day {t.rent_due_day}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-sm">£{t.rent_amount}</span>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                    t.payment_status === 'paid' ? 'bg-green-100 text-green-700'
                    : t.payment_status === 'overdue' ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'}`}>
                    {t.payment_status}
                  </span>
                </div>
              </div>
          ))}
      </div>
    </div>
  )
}

/* ── TENANTS ── */
function Tenants({ tenants, rooms, landlordId, onRefresh }: { tenants: Tenant[], rooms: Room[], landlordId: string, onRefresh: () => void }) {
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ full_name: '', phone: '', email: '', rent_amount: '', rent_due_day: '1', room_id: '', payment_status: 'pending' })

  const save = async () => {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('tenants').insert({
      landlord_id: landlordId,
      full_name: form.full_name,
      phone: form.phone,
      email: form.email,
      rent_amount: parseInt(form.rent_amount),
      rent_due_day: parseInt(form.rent_due_day),
      room_id: form.room_id || null,
      payment_status: form.payment_status,
    })
    setSaving(false)
    setShow(false)
    onRefresh()
  }

  const updateStatus = async (id: string, status: string) => {
    await createClient().from('tenants').update({ payment_status: status }).eq('id', id)
    onRefresh()
  }

  const remove = async (id: string) => {
    if (!confirm('Remove this tenant?')) return
    await createClient().from('tenants').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tenants</h1>
        <button onClick={() => setShow(true)} className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Tenant</button>
      </div>

      {tenants.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">No tenants yet.</div>
        : <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Name','Room','Rent','Status','Phone','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tenants.map(t => {
                  const room = rooms.find(r => r.id === t.room_id)
                  return (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 font-medium text-gray-900">{t.full_name}</td>
                      <td className="px-4 py-4 text-gray-500">{room?.title ?? '—'}</td>
                      <td className="px-4 py-4 font-semibold">£{t.rent_amount}</td>
                      <td className="px-4 py-4">
                        <select value={t.payment_status} onChange={e => updateStatus(t.id, e.target.value)}
                          className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer ${
                            t.payment_status === 'paid' ? 'bg-green-100 text-green-700'
                            : t.payment_status === 'overdue' ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'}`}>
                          <option value="paid">paid</option>
                          <option value="pending">pending</option>
                          <option value="overdue">overdue</option>
                        </select>
                      </td>
                      <td className="px-4 py-4 text-gray-500">{t.phone ?? '—'}</td>
                      <td className="px-4 py-4 flex gap-2">
                        {t.phone && (
                          <a href={`https://wa.me/${t.phone.replace(/\D/g,'')}?text=Hi ${t.full_name.split(' ')[0]}, reminder that your rent of £${t.rent_amount} is due.`}
                            target="_blank" rel="noopener noreferrer"
                            className="text-xs bg-green-500 text-white px-3 py-1.5 rounded-lg hover:bg-green-600">📲</a>
                        )}
                        <button onClick={() => remove(t.id)} className="text-xs text-red-400 hover:text-red-600">✕</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
      }

      {/* Modal add tenant */}
      {show && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add Tenant</h2>
            <div className="space-y-3">
              {[
                { label: 'Full Name *', key: 'full_name', type: 'text', placeholder: 'John Collins' },
                { label: 'Phone (WhatsApp)', key: 'phone', type: 'tel', placeholder: '+44 7700 900123' },
                { label: 'Email', key: 'email', type: 'email', placeholder: 'john@email.com' },
                { label: 'Rent Amount (£) *', key: 'rent_amount', type: 'number', placeholder: '850' },
                { label: 'Rent Due Day', key: 'rent_due_day', type: 'number', placeholder: '1' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-medium text-gray-500 mb-1">{f.label}</label>
                  <input type={f.type} placeholder={f.placeholder} value={(form as Record<string,string>)[f.key]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              ))}
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Room</label>
                <select value={form.room_id} onChange={e => setForm(p => ({ ...p, room_id: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">— No room assigned —</option>
                  {rooms.map(r => <option key={r.id} value={r.id}>{r.title} — £{r.price}</option>)}
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShow(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={save} disabled={saving || !form.full_name || !form.rent_amount}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Tenant'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── ROOMS ── */
function Rooms({ rooms, landlordId, onRefresh }: { rooms: Room[], landlordId: string, onRefresh: () => void }) {
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ title: '', price: '', room_type: 'Double', area: '', bills_included: false, photo_url: '' })

  const save = async () => {
    setSaving(true)
    await createClient().from('rooms').insert({
      landlord_id: landlordId,
      title: form.title,
      price: parseInt(form.price),
      room_type: form.room_type,
      area: form.area,
      bills_included: form.bills_included,
      photo_url: form.photo_url || null,
    })
    setSaving(false)
    setShow(false)
    onRefresh()
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this room?')) return
    await createClient().from('rooms').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Rooms</h1>
        <button onClick={() => setShow(true)} className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Room</button>
      </div>

      {rooms.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">No rooms yet. Add your first room!</div>
        : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map(r => (
              <div key={r.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {r.photo_url
                  ? <img src={r.photo_url} alt={r.title} className="w-full h-36 object-cover" />
                  : <div className="w-full h-36 bg-gray-100 flex items-center justify-center text-gray-300 text-3xl">🏠</div>
                }
                <div className="p-4">
                  <div className="flex items-start justify-between mb-1">
                    <span className="font-semibold text-gray-900 text-sm">{r.title}</span>
                    <button onClick={() => remove(r.id)} className="text-gray-300 hover:text-red-500 text-xs ml-2">✕</button>
                  </div>
                  <div className="text-2xl font-bold text-gray-900">£{r.price}<span className="text-sm font-normal text-gray-400">/mo</span></div>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-gray-500">{r.room_type}</span>
                    {r.area && <span className="text-xs text-gray-400">· {r.area}</span>}
                    {r.bills_included && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Bills incl.</span>}
                    {r.published && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Live</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
      }

      {/* Modal */}
      {show && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add Room</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Title *</label>
                <input type="text" placeholder="Double Room — Hackney" value={form.title}
                  onChange={e => setForm(p => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Price (£) *</label>
                  <input type="number" placeholder="850" value={form.price}
                    onChange={e => setForm(p => ({ ...p, price: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                  <select value={form.room_type} onChange={e => setForm(p => ({ ...p, room_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {['Single','Double','En-suite','Studio'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Area</label>
                <input type="text" placeholder="East London" value={form.area}
                  onChange={e => setForm(p => ({ ...p, area: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Photo URL (opcional)</label>
                <input type="url" placeholder="https://..." value={form.photo_url}
                  onChange={e => setForm(p => ({ ...p, photo_url: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.bills_included} onChange={e => setForm(p => ({ ...p, bills_included: e.target.checked }))} className="rounded" />
                <span className="text-sm text-gray-700">Bills included</span>
              </label>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShow(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={save} disabled={saving || !form.title || !form.price}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Room'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── PUBLISH ROOMS ── */
function PublishRooms({ rooms, onRefresh }: { rooms: Room[], landlordId: string, onRefresh: () => void }) {
  const toggle = async (id: string, current: boolean) => {
    await createClient().from('rooms').update({ published: !current }).eq('id', id)
    onRefresh()
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Publish Rooms</h1>
      <p className="text-gray-500 text-sm mb-6">Toggle ON to show your room on the public marketplace.</p>
      {rooms.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">Add rooms first.</div>
        : <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rooms.map(r => (
              <div key={r.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                {r.photo_url
                  ? <img src={r.photo_url} alt={r.title} className="w-full h-40 object-cover" />
                  : <div className="w-full h-40 bg-gray-100 flex items-center justify-center text-gray-300 text-4xl">🏠</div>
                }
                <div className="p-5">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold text-gray-900">{r.title}</span>
                    <button onClick={() => toggle(r.id, r.published)}
                      className={`relative w-12 h-6 rounded-full transition-colors ${r.published ? 'bg-blue-600' : 'bg-gray-300'}`}>
                      <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${r.published ? 'translate-x-7' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  <div className="text-sm text-gray-500">£{r.price}/mo · {r.room_type}</div>
                  {r.published
                    ? <div className="flex gap-4 mt-3 text-xs text-gray-500">
                        <span>👁 {r.views} views</span>
                        <span>💬 {r.enquiries} enquiries</span>
                        <span className="text-green-600 font-medium">🟢 Live</span>
                      </div>
                    : <div className="mt-3 text-xs text-gray-400">Not published — toggle ON to go live</div>
                  }
                </div>
              </div>
            ))}
          </div>
      }
    </div>
  )
}

/* ── CALENDAR ── */
function Calendar({ tenants }: { tenants: Tenant[] }) {
  const today = new Date()
  const month = today.toLocaleString('en-GB', { month: 'long', year: 'numeric' })
  const events = tenants.map(t => ({
    day: t.rent_due_day,
    text: `${t.full_name} — rent £${t.rent_amount}`,
    color: t.payment_status === 'paid' ? 'bg-green-100 text-green-800'
           : t.payment_status === 'overdue' ? 'bg-red-100 text-red-800'
           : 'bg-yellow-100 text-yellow-800'
  })).sort((a, b) => a.day - b.day)

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Calendar — {month}</h1>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {events.length === 0
          ? <p className="text-sm text-gray-400 text-center py-4">No events yet. Add tenants to see rent due dates.</p>
          : <div className="space-y-3">
              {events.map((e, i) => (
                <div key={i} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-600">{e.day}</div>
                  <div className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg ${e.color}`}>{e.text}</div>
                </div>
              ))}
            </div>
        }
      </div>
    </div>
  )
}

/* ── DOCUMENTS ── */
function Documents({ tenants, landlordId }: { tenants: Tenant[], landlordId: string }) {
  const [docs, setDocs] = useState<Record<string, {id:string,name:string,doc_type:string}[]>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (tenants.length === 0) { setLoading(false); return }
    const supabase = createClient()
    supabase.from('documents').select('*').eq('landlord_id', landlordId).then(({ data }) => {
      const grouped: Record<string, {id:string,name:string,doc_type:string}[]> = {}
      tenants.forEach(t => grouped[t.id] = [])
      ;(data ?? []).forEach((d: {id:string,tenant_id:string,name:string,doc_type:string}) => {
        if (grouped[d.tenant_id]) grouped[d.tenant_id].push(d)
      })
      setDocs(grouped)
      setLoading(false)
    })
  }, [tenants, landlordId])

  if (loading) return <div className="text-gray-400 text-sm">Loading...</div>

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Documents</h1>
      {tenants.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">No tenants yet.</div>
        : <div className="space-y-4">
            {tenants.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-900">👤 {t.full_name}</h2>
                  <button className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">+ Upload</button>
                </div>
                {(docs[t.id] ?? []).length === 0
                  ? <p className="text-sm text-red-400">No documents uploaded yet.</p>
                  : <div className="space-y-2">
                      {(docs[t.id] ?? []).map(d => (
                        <div key={d.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                          <span className="text-lg">{d.doc_type === 'PDF' ? '📄' : '🖼️'}</span>
                          <span className="text-sm text-gray-700 flex-1">{d.name}</span>
                          <span className="text-xs text-green-600 font-medium">✅</span>
                        </div>
                      ))}
                    </div>
                }
              </div>
            ))}
          </div>
      }
    </div>
  )
}
