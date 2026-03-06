'use client'
import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'
import type { Tenant } from '@/lib/types'

type Tab = 'overview' | 'houses' | 'tenants' | 'publish' | 'calendar' | 'documents' | 'expenses' | 'profit'

type Property = {
  id: string
  landlord_id: string
  address: string
  city: string
  postcode: string | null
  total_rooms: number
  property_type: string
  description: string | null
  created_at: string
}

type Room = {
  id: string
  landlord_id: string
  property_id: string | null
  title: string
  price: number
  room_type: string
  area: string | null
  bills_included: boolean
  published: boolean
  photo_url: string | null
  enquiries: number
  views: number
}

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'overview',    label: 'Overview',    icon: '📊' },
  { id: 'houses',    label: 'Houses',    icon: '🏠' },
  { id: 'tenants',   label: 'Tenants',   icon: '👥' },
  { id: 'publish',   label: 'Publish',   icon: '📢' },
  { id: 'calendar',  label: 'Calendar',  icon: '📅' },
  { id: 'documents', label: 'Documents', icon: '📄' },
  { id: 'expenses',  label: 'Expenses',  icon: '💸' },
  { id: 'profit',    label: 'Profit',    icon: '💰' },
]

export default function Dashboard() {
  const router = useRouter()
  const [user, setUser]             = useState<User | null>(null)
  const [tab, setTab]               = useState<Tab>('overview')
  const [properties, setProperties] = useState<Property[]>([])
  const [rooms, setRooms]           = useState<Room[]>([])
  const [tenants, setTenants]       = useState<Tenant[]>([])
  const [loading, setLoading]       = useState(true)

  const fetchData = useCallback(async (uid: string) => {
    const supabase = createClient()
    const [{ data: p }, { data: r }, { data: t }] = await Promise.all([
      supabase.from('properties').select('*').eq('landlord_id', uid).order('created_at', { ascending: false }),
      supabase.from('rooms').select('*').eq('landlord_id', uid).order('created_at', { ascending: false }),
      supabase.from('tenants').select('*').eq('landlord_id', uid).order('created_at', { ascending: false }),
    ])
    setProperties(p ?? [])
    setRooms(r ?? [])
    setTenants(t ?? [])
  }, [])

  useEffect(() => {
    createClient().auth.getUser().then(({ data }) => {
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
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col fixed h-full z-10">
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
          <div className="text-xs text-gray-300 mt-3 text-center">🏠 by C. Lucas · London 🇬🇧<br/>Powered by RentFlow</div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 ml-64 p-8 overflow-y-auto">
        {tab === 'overview'   && <Overview properties={properties} rooms={rooms} tenants={tenants} />}
        {tab === 'houses'     && <Properties properties={properties} rooms={rooms} landlordId={user!.id} onRefresh={refresh} />}
        {tab === 'tenants'    && <Tenants tenants={tenants} rooms={rooms} landlordId={user!.id} onRefresh={refresh} />}
        {tab === 'publish'    && <PublishRooms rooms={rooms} properties={properties} onRefresh={refresh} />}
        {tab === 'calendar'   && <Calendar tenants={tenants} />}
        {tab === 'documents'  && <Documents tenants={tenants} landlordId={user!.id} />}
        {tab === 'expenses'   && <Expenses landlordId={user!.id} tenants={tenants} />}
        {tab === 'profit'     && <Profit tenants={tenants} landlordId={user!.id} />}
      </main>
    </div>
  )
}

/* ── OVERVIEW ── */
function Overview({ properties, rooms, tenants }: { properties: Property[], rooms: Room[], tenants: Tenant[] }) {
  const totalIncome = tenants.filter(t => t.payment_status === 'paid').reduce((s, t) => s + t.rent_amount, 0)
  const published = rooms.filter(r => r.published).length
  const overdue = tenants.filter(t => t.payment_status === 'overdue').length

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Overview</h1>
      {properties.length === 0 ? (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-8 text-center">
          <div className="text-4xl mb-3">🏠</div>
          <h2 className="font-semibold text-blue-900 mb-1">Welcome to RentFlow!</h2>
          <p className="text-blue-700 text-sm mb-4">Start by adding your first house in the <strong>Houses</strong> tab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Monthly Income', value: `£${totalIncome}`, sub: `${tenants.filter(t=>t.payment_status==='paid').length} paid`, up: true },
            { label: 'Houses',     value: properties.length.toString(), sub: 'managed', up: true },
            { label: 'Rooms Listed',   value: published.toString(), sub: 'live on marketplace', up: true },
            { label: 'Overdue',        value: overdue.toString(), sub: overdue > 0 ? 'action needed' : 'all good', up: overdue === 0 },
          ].map(s => (
            <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-sm text-gray-500 mb-1">{s.label}</div>
              <div className="text-3xl font-bold text-gray-900 mb-1">{s.value}</div>
              <div className={`text-xs font-medium ${s.up ? 'text-green-600' : 'text-red-500'}`}>{s.sub}</div>
            </div>
          ))}
        </div>
      )}

      {/* Properties summary */}
      {properties.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Houses</h2>
          <div className="space-y-3">
            {properties.map(p => {
              const propRooms = rooms.filter(r => r.property_id === p.id)
              const occupied = propRooms.filter(r => tenants.find(t => t.room_id === r.id)).length
              return (
                <div key={p.id} className="flex items-center justify-between py-3 border-b border-gray-50 last:border-0">
                  <div>
                    <div className="font-medium text-gray-900 text-sm">{p.address}</div>
                    <div className="text-xs text-gray-400">{p.property_type} · {p.city}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-gray-900">{propRooms.length} rooms</div>
                    <div className="text-xs text-gray-400">{occupied} occupied</div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

/* ── PROPERTIES → ROOMS ── */
function Properties({ properties, rooms, landlordId, onRefresh }: {
  properties: Property[], rooms: Room[], landlordId: string, onRefresh: () => void
}) {
  const [showProp, setShowProp]     = useState(false)
  const [showRoom, setShowRoom]     = useState<string | null>(null) // property_id
  const [savingProp, setSavingProp] = useState(false)
  const [savingRoom, setSavingRoom] = useState(false)
  const [expanded, setExpanded]     = useState<string | null>(null)

  const [propForm, setPropForm] = useState({ address: '', city: 'London', postcode: '', property_type: 'House', total_rooms: '1' })
  const [roomForm, setRoomForm] = useState({ title: '', price: '', room_type: 'Double', bills_included: false, photo_url: '' })

  const saveProp = async () => {
    setSavingProp(true)
    await createClient().from('houses').insert({
      landlord_id: landlordId,
      address: propForm.address,
      city: propForm.city,
      postcode: propForm.postcode || null,
      property_type: propForm.property_type,
      total_rooms: parseInt(propForm.total_rooms),
    })
    setSavingProp(false)
    setShowProp(false)
    setPropForm({ address: '', city: 'London', postcode: '', property_type: 'House', total_rooms: '1' })
    onRefresh()
  }

  const saveRoom = async (propertyId: string) => {
    setSavingRoom(true)
    const prop = properties.find(p => p.id === propertyId)
    await createClient().from('rooms').insert({
      landlord_id: landlordId,
      property_id: propertyId,
      title: roomForm.title || `Room — ${prop?.address}`,
      price: parseInt(roomForm.price),
      room_type: roomForm.room_type,
      area: prop?.city ?? 'London',
      bills_included: roomForm.bills_included,
      photo_url: roomForm.photo_url || null,
    })
    setSavingRoom(false)
    setShowRoom(null)
    setRoomForm({ title: '', price: '', room_type: 'Double', bills_included: false, photo_url: '' })
    onRefresh()
  }

  const deleteProp = async (id: string) => {
    if (!confirm('Delete this property and all its rooms?')) return
    await createClient().from('houses').delete().eq('id', id)
    onRefresh()
  }

  const deleteRoom = async (id: string) => {
    if (!confirm('Delete this room?')) return
    await createClient().from('rooms').delete().eq('id', id)
    onRefresh()
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Properties</h1>
        <button onClick={() => setShowProp(true)} className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700">
          + Add Property
        </button>
      </div>

      {properties.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
            <div className="text-4xl mb-3">🏠</div>
            <p className="font-medium">No properties yet</p>
            <p className="text-sm mt-1">Add your first property to get started</p>
          </div>
        : <div className="space-y-4">
            {properties.map(prop => {
              const propRooms = rooms.filter(r => r.property_id === prop.id)
              const isExpanded = expanded === prop.id
              return (
                <div key={prop.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                  {/* Property header */}
                  <div className="flex items-center justify-between p-5 cursor-pointer hover:bg-gray-50"
                    onClick={() => setExpanded(isExpanded ? null : prop.id)}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-xl">🏠</div>
                      <div>
                        <div className="font-semibold text-gray-900">{prop.address}</div>
                        <div className="text-xs text-gray-400">{prop.property_type} · {prop.city}{prop.postcode ? ` · ${prop.postcode}` : ''}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-gray-500">{propRooms.length} room{propRooms.length !== 1 ? 's' : ''}</span>
                      <button onClick={e => { e.stopPropagation(); deleteProp(prop.id) }} className="text-gray-300 hover:text-red-500 text-xs p-1">✕</button>
                      <span className="text-gray-400 text-xs">{isExpanded ? '▲' : '▼'}</span>
                    </div>
                  </div>

                  {/* Rooms list */}
                  {isExpanded && (
                    <div className="border-t border-gray-100 p-4">
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-sm font-medium text-gray-600">Rooms</span>
                        <button onClick={() => setShowRoom(prop.id)}
                          className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">
                          + Add Room
                        </button>
                      </div>
                      {propRooms.length === 0
                        ? <p className="text-xs text-gray-400 py-2">No rooms yet — add your first room!</p>
                        : <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {propRooms.map(room => (
                              <div key={room.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                                <div className="flex items-center gap-3">
                                  {room.photo_url
                                    ? <img src={room.photo_url} alt={room.title} className="w-12 h-12 object-cover rounded-lg" />
                                    : <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-gray-400">🛏</div>
                                  }
                                  <div>
                                    <div className="text-sm font-medium text-gray-900">{room.title}</div>
                                    <div className="text-xs text-gray-400">£{room.price}/mo · {room.room_type}</div>
                                    <div className="flex gap-1 mt-1">
                                      {room.bills_included && <span className="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">Bills</span>}
                                      {room.published && <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full">Live</span>}
                                    </div>
                                  </div>
                                </div>
                                <button onClick={() => deleteRoom(room.id)} className="text-gray-300 hover:text-red-500 text-xs p-1">✕</button>
                              </div>
                            ))}
                          </div>
                      }
                    </div>
                  )}
                </div>
              )
            })}
          </div>
      }

      {/* Modal — Add Property */}
      {showProp && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add Property</h2>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Address *</label>
                <input type="text" placeholder="123 High Street, Hackney" value={propForm.address}
                  onChange={e => setPropForm(p => ({ ...p, address: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">City</label>
                  <input type="text" placeholder="London" value={propForm.city}
                    onChange={e => setPropForm(p => ({ ...p, city: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Postcode</label>
                  <input type="text" placeholder="E8 1AB" value={propForm.postcode}
                    onChange={e => setPropForm(p => ({ ...p, postcode: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                  <select value={propForm.property_type} onChange={e => setPropForm(p => ({ ...p, property_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {['House','Flat','HMO','Studio'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Total Rooms</label>
                  <input type="number" min="1" placeholder="3" value={propForm.total_rooms}
                    onChange={e => setPropForm(p => ({ ...p, total_rooms: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowProp(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={saveProp} disabled={savingProp || !propForm.address}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {savingProp ? 'Saving...' : 'Add Property'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal — Add Room */}
      {showRoom && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Add Room</h2>
            <p className="text-xs text-gray-400 mb-4">{properties.find(p => p.id === showRoom)?.address}</p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Room Name</label>
                <input type="text" placeholder="Double Room, Room 1, Master..." value={roomForm.title}
                  onChange={e => setRoomForm(p => ({ ...p, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Price (£) *</label>
                  <input type="number" placeholder="850" value={roomForm.price}
                    onChange={e => setRoomForm(p => ({ ...p, price: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Type</label>
                  <select value={roomForm.room_type} onChange={e => setRoomForm(p => ({ ...p, room_type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {['Single','Double','En-suite','Studio'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Photo URL (opcional)</label>
                <input type="url" placeholder="https://..." value={roomForm.photo_url}
                  onChange={e => setRoomForm(p => ({ ...p, photo_url: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={roomForm.bills_included} onChange={e => setRoomForm(p => ({ ...p, bills_included: e.target.checked }))} className="rounded" />
                <span className="text-sm text-gray-700">Bills included</span>
              </label>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowRoom(null)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button onClick={() => saveRoom(showRoom)} disabled={savingRoom || !roomForm.price}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-700 disabled:opacity-50">
                {savingRoom ? 'Saving...' : 'Add Room'}
              </button>
            </div>
          </div>
        </div>
      )}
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
    await createClient().from('tenants').insert({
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
        ? <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">
            <div className="text-4xl mb-3">👥</div>
            <p className="font-medium">No tenants yet</p>
          </div>
        : <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>{['Name','Room','Rent','Status','Actions'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tenants.map(t => {
                  const room = rooms.find(r => r.id === t.room_id)
                  return (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 font-medium text-gray-900">{t.full_name}</td>
                      <td className="px-4 py-4 text-gray-500 text-xs">{room?.title ?? '—'}</td>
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
              <button onClick={() => setShow(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={saving || !form.full_name || !form.rent_amount}
                className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50">
                {saving ? 'Saving...' : 'Add Tenant'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ── PUBLISH ROOMS ── */
function PublishRooms({ rooms, properties, onRefresh }: { rooms: Room[], properties: Property[], onRefresh: () => void }) {
  const toggle = async (id: string, current: boolean) => {
    await createClient().from('rooms').update({ published: !current }).eq('id', id)
    onRefresh()
  }
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-2">Publish Rooms</h1>
      <p className="text-gray-500 text-sm mb-6">Toggle ON to show your room on the public marketplace.</p>
      {rooms.length === 0
        ? <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">Add properties and rooms first.</div>
        : <div className="space-y-6">
            {properties.map(prop => {
              const propRooms = rooms.filter(r => r.property_id === prop.id)
              if (propRooms.length === 0) return null
              return (
                <div key={prop.id}>
                  <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">🏠 {prop.address}</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {propRooms.map(r => (
                      <div key={r.id} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                        {r.photo_url
                          ? <img src={r.photo_url} alt={r.title} className="w-full h-36 object-cover" />
                          : <div className="w-full h-36 bg-gray-100 flex items-center justify-center text-gray-300 text-4xl">🛏</div>
                        }
                        <div className="p-4">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-gray-900 text-sm">{r.title}</span>
                            <button onClick={() => toggle(r.id, r.published)}
                              className={`relative w-12 h-6 rounded-full transition-colors ${r.published ? 'bg-blue-600' : 'bg-gray-300'}`}>
                              <span className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${r.published ? 'translate-x-7' : 'translate-x-1'}`} />
                            </button>
                          </div>
                          <div className="text-xs text-gray-400">£{r.price}/mo · {r.room_type}</div>
                          {r.published
                            ? <div className="text-xs text-green-600 font-medium mt-2">🟢 Live on marketplace</div>
                            : <div className="text-xs text-gray-400 mt-2">Toggle ON to go live</div>
                          }
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
      }
    </div>
  )
}

/* ── CALENDAR ── */
function Calendar({ tenants }: { tenants: Tenant[] }) {
  const month = new Date().toLocaleString('en-GB', { month: 'long', year: 'numeric' })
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
          ? <p className="text-sm text-gray-400 text-center py-4">No events yet.</p>
          : events.map((e, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center text-sm font-bold text-gray-600">{e.day}</div>
                <div className={`flex-1 text-sm font-medium px-3 py-2 rounded-lg ${e.color}`}>{e.text}</div>
              </div>
            ))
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
    createClient().from('documents').select('*').eq('landlord_id', landlordId).then(({ data }) => {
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
        ? <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400">No tenants yet.</div>
        : <div className="space-y-4">
            {tenants.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold text-gray-900">👤 {t.full_name}</h2>
                  <button className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700">+ Upload</button>
                </div>
                {(docs[t.id] ?? []).length === 0
                  ? <p className="text-sm text-red-400">No documents uploaded yet.</p>
                  : (docs[t.id] ?? []).map(d => (
                      <div key={d.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                        <span>{d.doc_type === 'PDF' ? '📄' : '🖼️'}</span>
                        <span className="text-sm text-gray-700 flex-1">{d.name}</span>
                        <span className="text-xs text-green-600">✅</span>
                      </div>
                    ))
                }
              </div>
            ))}
          </div>
      }
    </div>
  )
}


/* -- EXPENSES -- */
type Expense = { id: string; description: string; amount: number; category: string; date: string }

function Expenses({ landlordId, tenants }: { landlordId: string; tenants: Tenant[] }) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [show, setShow] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ description: '', amount: '', category: 'Repairs', date: new Date().toISOString().split('T')[0] })

  const fetchExpenses = useCallback(async () => {
    const { data } = await createClient().from('expenses').select('*').eq('landlord_id', landlordId).order('date', { ascending: false })
    setExpenses(data ?? [])
  }, [landlordId])

  useEffect(() => { fetchExpenses() }, [fetchExpenses])

  const save = async () => {
    setSaving(true)
    await createClient().from('expenses').insert({ landlord_id: landlordId, description: form.description, amount: parseFloat(form.amount), category: form.category, date: form.date })
    setSaving(false); setShow(false)
    setForm({ description: '', amount: '', category: 'Repairs', date: new Date().toISOString().split('T')[0] })
    fetchExpenses()
  }

  const remove = async (id: string) => { await createClient().from('expenses').delete().eq('id', id); fetchExpenses() }

  const total = expenses.reduce((s, e) => s + e.amount, 0)
  const totalIncome = tenants.filter(t => t.payment_status === 'paid').reduce((s, t) => s + t.rent_amount, 0)
  const CATEGORIES = ['Repairs', 'Utilities', 'Insurance', 'Mortgage', 'Agency Fees', 'Cleaning', 'Other']
  const catColors: Record<string, string> = { 'Repairs': 'bg-orange-100 text-orange-700', 'Utilities': 'bg-blue-100 text-blue-700', 'Insurance': 'bg-purple-100 text-purple-700', 'Mortgage': 'bg-red-100 text-red-700', 'Agency Fees': 'bg-yellow-100 text-yellow-700', 'Cleaning': 'bg-green-100 text-green-700', 'Other': 'bg-gray-100 text-gray-700' }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
        <button onClick={() => setShow(true)} className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700">+ Add Expense</button>
      </div>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[{ label: 'Total Expenses', value: `�${total.toFixed(0)}`, color: 'text-red-500' }, { label: 'Total Income', value: `�${totalIncome}`, color: 'text-green-600' }, { label: 'Net Profit', value: `�${(totalIncome-total).toFixed(0)}`, color: totalIncome-total>=0?'text-green-600':'text-red-500' }].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <div className="text-sm text-gray-500 mb-1">{s.label}</div>
            <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>
      {expenses.length === 0 ? <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-400"><div className="text-4xl mb-3">??</div><p>No expenses yet.</p></div>
        : <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200"><tr>{['Date','Description','Category','Amount',''].map(h => <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-gray-100">
                {expenses.map(e => (
                  <tr key={e.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-400 text-xs">{e.date}</td>
                    <td className="px-4 py-3 text-gray-900">{e.description}</td>
                    <td className="px-4 py-3"><span className={`text-xs font-medium px-2 py-1 rounded-full ${catColors[e.category]??'bg-gray-100 text-gray-700'}`}>{e.category}</span></td>
                    <td className="px-4 py-3 font-semibold text-red-500">-�{e.amount.toFixed(0)}</td>
                    <td className="px-4 py-3"><button onClick={() => remove(e.id)} className="text-gray-300 hover:text-red-500 text-xs">?</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
      }
      {show && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Add Expense</h2>
            <div className="space-y-3">
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Description *</label><input type="text" placeholder="Boiler repair..." value={form.description} onChange={e => setForm(p=>({...p,description:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs font-medium text-gray-500 mb-1">Amount (�) *</label><input type="number" placeholder="150" value={form.amount} onChange={e => setForm(p=>({...p,amount:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-xs font-medium text-gray-500 mb-1">Date</label><input type="date" value={form.date} onChange={e => setForm(p=>({...p,date:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              </div>
              <div><label className="block text-xs font-medium text-gray-500 mb-1">Category</label><select value={form.category} onChange={e => setForm(p=>({...p,category:e.target.value}))} className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select></div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShow(false)} className="flex-1 border border-gray-200 text-gray-600 py-2.5 rounded-xl text-sm">Cancel</button>
              <button onClick={save} disabled={saving||!form.description||!form.amount} className="flex-1 bg-blue-600 text-white py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50">{saving?'Saving...':'Add Expense'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* -- PROFIT -- */
function Profit({ tenants, landlordId }: { tenants: Tenant[]; landlordId: string }) {
  const [expenses, setExpenses] = useState<Expense[]>([])
  useEffect(() => { createClient().from('expenses').select('*').eq('landlord_id', landlordId).then(({ data }) => setExpenses(data ?? [])) }, [landlordId])
  const totalIncome   = tenants.reduce((s, t) => s + t.rent_amount, 0)
  const paidIncome    = tenants.filter(t => t.payment_status === 'paid').reduce((s, t) => s + t.rent_amount, 0)
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0)
  const netProfit     = paidIncome - totalExpenses
  const CATEGORIES    = ['Repairs','Utilities','Insurance','Mortgage','Agency Fees','Cleaning','Other']
  const expByCategory = CATEGORIES.map(cat => ({ cat, total: expenses.filter(e=>e.category===cat).reduce((s,e)=>s+e.amount,0) })).filter(c=>c.total>0)
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Profit & Loss</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[{ label:'?? Total Rent', value:`�${totalIncome}`, sub:'per month', color:'text-gray-900' }, { label:'?? Expenses', value:`�${totalExpenses.toFixed(0)}`, sub:`${expenses.length} logged`, color:'text-red-500' }, { label:'?? Net Profit', value:`${netProfit>=0?'+':''}�${netProfit.toFixed(0)}`, sub:netProfit>=0?'?? Profitable':'?? In deficit', color:netProfit>=0?'text-green-600':'text-red-500' }].map(s => (
          <div key={s.label} className={`bg-white rounded-xl border border-gray-200 p-6 text-center ${netProfit>=0&&s.label.includes('Profit')?'bg-green-50 border-green-200':''}`}>
            <div className="text-sm text-gray-500 mb-2">{s.label}</div>
            <div className={`text-4xl font-bold ${s.color}`}>{s.value}</div>
            <div className="text-xs text-gray-400 mt-1">{s.sub}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Income Breakdown</h2>
          {tenants.length===0?<p className="text-sm text-gray-400">No tenants yet.</p>:tenants.map(t=>(
            <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm text-gray-700">{t.full_name}</span>
              <div className="flex items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded-full ${t.payment_status==='paid'?'bg-green-100 text-green-700':t.payment_status==='overdue'?'bg-red-100 text-red-700':'bg-yellow-100 text-yellow-700'}`}>{t.payment_status}</span>
                <span className="font-semibold text-sm">�{t.rent_amount}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Expenses by Category</h2>
          {expByCategory.length===0?<p className="text-sm text-gray-400">No expenses logged yet.</p>:expByCategory.map(c=>(
            <div key={c.cat} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
              <span className="text-sm text-gray-700">{c.cat}</span>
              <span className="font-semibold text-sm text-red-500">-�{c.total.toFixed(0)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

