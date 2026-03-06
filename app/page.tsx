import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-sm">R</span>
          </div>
          <span className="font-bold text-xl text-gray-900">RentFlow</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/marketplace" className="text-gray-600 hover:text-gray-900 text-sm font-medium">
            Browse Rooms
          </Link>
          <Link href="/login" className="text-gray-600 hover:text-gray-900 text-sm font-medium px-3 py-2">
            Login
          </Link>
          <Link href="/register" className="bg-blue-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
            For Landlords
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-sm font-medium px-4 py-2 rounded-full mb-6">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          247 rooms available across London
        </div>
        <h1 className="text-5xl font-bold text-gray-900 mb-6 leading-tight">
          Find your perfect room.<br />
          <span className="text-blue-600">No fees. No hassle.</span>
        </h1>
        <p className="text-xl text-gray-500 mb-10 max-w-2xl mx-auto">
          Rooms listed directly by landlords. No agency fees, no middlemen.
          Browse, contact, move in.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/marketplace" className="bg-blue-600 text-white font-semibold px-8 py-4 rounded-xl hover:bg-blue-700 transition-colors text-lg">
            Browse Rooms →
          </Link>
          <Link href="/register" className="border border-gray-200 text-gray-700 font-semibold px-8 py-4 rounded-xl hover:bg-gray-50 transition-colors text-lg">
            List Your Property
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="border-t border-gray-100 py-12">
        <div className="max-w-4xl mx-auto px-6 grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          {[
            { value: '247', label: 'Rooms Available' },
            { value: '89', label: 'Landlords' },
            { value: '£0', label: 'Finder Fees' },
            { value: '⚡ Live', label: 'Updated' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-3xl font-bold text-gray-900">{stat.value}</div>
              <div className="text-sm text-gray-500 mt-1">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* For Landlords CTA */}
      <section className="bg-blue-600 py-16">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Are you a landlord?</h2>
          <p className="text-blue-100 text-lg mb-8">
            Manage your properties, collect rent, and find tenants — all in one place.
            Start free for 30 days.
          </p>
          <Link href="/register" className="bg-white text-blue-600 font-bold px-8 py-4 rounded-xl hover:bg-blue-50 transition-colors text-lg inline-block">
            Start Free Trial →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-4xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-gray-500 text-sm">© 2026 RentFlow. All rights reserved.</span>
          <div className="flex gap-6 text-sm text-gray-400">
            <Link href="/marketplace">Browse</Link>
            <Link href="/register">For Landlords</Link>
            <Link href="/login">Login</Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
