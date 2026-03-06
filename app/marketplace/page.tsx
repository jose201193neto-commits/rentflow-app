import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { Room } from '@/lib/types'

export const revalidate = 60 // revalida a cada 60s

export default async function Marketplace() {
  const supabase = await createServerSupabaseClient()
  const { data: rooms } = await supabase
    .from('rooms')
    .select('*')
    .eq('published', true)
    .order('created_at', { ascending: false })

  const list: Room[] = rooms ?? []

  return (
    <main className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">R</span>
          </div>
          <span className="font-bold text-xl text-gray-900">RentFlow</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-gray-600 hover:text-gray-900 text-sm font-medium px-3 py-2">Login</Link>
          <Link href="/register" className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            For Landlords
          </Link>
        </div>
      </nav>

      {/* Header */}
      <section className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-3xl font-bold text-gray-900">Rooms in London</h1>
          <span className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full flex items-center gap-1">
            <span className="w-2 h-2 bg-green-500 rounded-full inline-block"></span>
            {list.length} available
          </span>
        </div>
        <p className="text-gray-500 mb-8">Direct from landlords. No agency fees.</p>

        {list.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🏠</div>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">No rooms listed yet</h2>
            <p className="text-gray-400 mb-6">Be the first landlord to list a room!</p>
            <Link href="/register" className="bg-blue-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors inline-block">
              List Your Room Free →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="bg-blue-600 py-12 mt-8">
        <div className="max-w-2xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-bold text-white mb-3">Have a room to rent?</h2>
          <p className="text-blue-100 mb-6">List it free and get enquiries directly to your phone.</p>
          <Link href="/register" className="bg-white text-blue-600 font-bold px-6 py-3 rounded-xl hover:bg-blue-50 transition-colors inline-block">
            List Your Room Free →
          </Link>
        </div>
      </section>
    </main>
  )
}

function RoomCard({ room }: { room: Room }) {
  const fallback = 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80'
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow">
      <div className="relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={room.photo_url || fallback}
          alt={room.title}
          className="w-full h-44 object-cover"
        />
        {room.bills_included && (
          <span className="absolute top-3 left-3 text-xs bg-green-500 text-white px-2 py-1 rounded-full font-medium">
            Bills included
          </span>
        )}
        <span className="absolute top-3 right-3 text-xs bg-white text-gray-700 px-2 py-1 rounded-full shadow font-medium">
          {room.room_type}
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1 text-sm leading-tight">{room.title}</h3>
        <div className="text-xs text-gray-400 mb-3">
          {room.area && `${room.area} · `}Available now
        </div>
        <div className="flex items-center justify-between">
          <span className="text-2xl font-bold text-gray-900">
            £{room.price}
            <span className="text-sm font-normal text-gray-400">/mo</span>
          </span>
          <a
            href={`mailto:hello@rentflow.co.uk?subject=Enquiry: ${encodeURIComponent(room.title)}`}
            className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Contact
          </a>
        </div>
        {room.views > 0 && (
          <div className="text-xs text-gray-300 mt-2">👁 {room.views} views</div>
        )}
      </div>
    </div>
  )
}
